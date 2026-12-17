"""Tests for scripts/build_apk.py. No real build tools are run."""

from __future__ import annotations

import runpy
import sys
from pathlib import Path
from subprocess import CompletedProcess
from typing import Any

import pytest

import build_apk
import release_key

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring


@pytest.mark.smoke
def test_smoke_reports_missing_toolchain(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(build_apk.shutil, "which", lambda _name: None)
    problems = build_apk.toolchain_problems({})
    assert any("Java" in p for p in problems)
    assert any("ANDROID_HOME" in p for p in problems)


def test_complete_toolchain_has_no_problems(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(build_apk.shutil, "which", lambda name: f"/bin/{name}")
    assert not build_apk.toolchain_problems({"ANDROID_HOME": str(tmp_path)})
    assert not build_apk.toolchain_problems({"ANDROID_SDK_ROOT": str(tmp_path)})


def test_missing_sdk_folder_is_reported(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(build_apk.shutil, "which", lambda name: f"/bin/{name}")
    problems = build_apk.toolchain_problems({"ANDROID_HOME": str(tmp_path / "nope")})
    assert len(problems) == 1
    assert "missing folder" in problems[0]


def test_main_fails_cleanly_without_toolchain(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    monkeypatch.setattr(build_apk.shutil, "which", lambda _name: None)
    monkeypatch.delenv("ANDROID_HOME", raising=False)
    monkeypatch.delenv("ANDROID_SDK_ROOT", raising=False)
    assert build_apk.main([]) == 1
    assert "Cannot build yet" in caplog.text


def test_run_raises_on_failure(tmp_path: Path) -> None:
    with pytest.raises(build_apk.BuildError):
        build_apk.run(["false"], tmp_path)
    build_apk.run(["true"], tmp_path)


def test_find_output(tmp_path: Path) -> None:
    with pytest.raises(build_apk.BuildError, match="no apk"):
        build_apk.find_output(tmp_path, "apk/release/*.apk")
    out = tmp_path / "app" / "build" / "outputs" / "apk" / "release"
    out.mkdir(parents=True)
    (out / "app-release.apk").write_bytes(b"x")
    found = build_apk.find_output(tmp_path, "apk/release/*.apk")
    assert found.name == "app-release.apk"


def _fake_project(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> list[Any]:
    """An app folder with Gradle outputs already in place, and a recording run()."""
    calls: list[Any] = []
    app = tmp_path / "app"
    outputs = app / "android" / "app" / "build" / "outputs"
    (outputs / "apk" / "release").mkdir(parents=True)
    (outputs / "apk" / "release" / "app-release.apk").write_bytes(b"apk")
    (outputs / "bundle" / "release").mkdir(parents=True)
    (outputs / "bundle" / "release" / "app-release.aab").write_bytes(b"aab")
    dist = tmp_path / "dist"
    monkeypatch.setattr(build_apk, "APP", app)
    monkeypatch.setattr(build_apk, "DIST", dist)
    monkeypatch.setattr(build_apk, "APK_OUT", dist / "oban-learns-math.apk")
    release = dist / "oban-learns-math-release"
    monkeypatch.setattr(build_apk, "RELEASE_APK", release.with_suffix(".apk"))
    monkeypatch.setattr(build_apk, "RELEASE_AAB", release.with_suffix(".aab"))
    monkeypatch.setattr(build_apk, "toolchain_problems", lambda *_a: [])
    monkeypatch.setattr(
        build_apk, "run", lambda cmd, cwd, env=None: calls.append((list(cmd), env))
    )
    monkeypatch.setattr(
        build_apk.fetch_voice, "install", lambda: calls.append((["fetch_voice"], None))
    )
    return calls


def test_debug_build_runs_steps_in_order(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    calls = _fake_project(tmp_path, monkeypatch)
    (out,) = build_apk.build()
    assert out.name == "oban-learns-math.apk"
    assert out.read_bytes() == b"apk"
    assert [c[0][0] for c in calls] == ["npm", "fetch_voice", "npx", "./gradlew"]
    assert "--clean" in calls[2][0]
    assert calls[3][0] == ["./gradlew", "assembleRelease"]
    assert not calls[3][1]


def test_release_build_signs_and_makes_an_aab(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    calls = _fake_project(tmp_path, monkeypatch)
    key = release_key.Signing(tmp_path / "k.jks", "monkeymath", "secret")
    monkeypatch.setattr(build_apk.release_key, "load", lambda: key)
    monkeypatch.setattr(build_apk, "version_code", lambda: 42)
    apk, aab = build_apk.build(release=True)
    assert apk.name == "oban-learns-math-release.apk"
    assert aab.name == "oban-learns-math-release.aab"
    assert aab.read_bytes() == b"aab"
    assert calls[3][0] == ["./gradlew", "assembleRelease", "bundleRelease"]
    env = calls[3][1]
    assert env["MONKEYMATH_STORE_FILE"] == str(tmp_path / "k.jks")
    assert env["MONKEYMATH_KEY_PASSWORD"] == "secret"
    assert env["MONKEYMATH_VERSION_CODE"] == "42"
    # Prebuild needs the same variables, so the plugin runs with them set.
    assert calls[2][1] == env
    # The password never appears on a command line.
    assert all("secret" not in " ".join(c[0]) for c in calls)


def test_build_stops_when_the_voice_cannot_be_fetched(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _fake_project(tmp_path, monkeypatch)

    def broken() -> None:
        raise build_apk.fetch_voice.FetchError("checksum mismatch for model")

    monkeypatch.setattr(build_apk.fetch_voice, "install", broken)
    with pytest.raises(build_apk.BuildError, match="checksum mismatch"):
        build_apk.build()


def test_release_build_needs_the_upload_key(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    calls = _fake_project(tmp_path, monkeypatch)

    def missing() -> release_key.Signing:
        raise release_key.SigningError("No upload key")

    monkeypatch.setattr(build_apk.release_key, "load", missing)
    with pytest.raises(build_apk.BuildError, match="No upload key"):
        build_apk.build(release=True)
    assert not calls


def test_version_code_counts_commits(monkeypatch: pytest.MonkeyPatch) -> None:
    def git(*_a: Any, **_k: Any) -> CompletedProcess[str]:
        return CompletedProcess([], 0, "57\n", "")

    monkeypatch.setattr(build_apk.subprocess, "run", git)
    assert build_apk.version_code() == 57
    monkeypatch.setattr(
        build_apk.subprocess, "run", lambda *_a, **_k: CompletedProcess([], 128, "", "")
    )
    with pytest.raises(build_apk.BuildError, match="commit count"):
        build_apk.version_code()


def test_version_code_from_this_repo() -> None:
    assert build_apk.version_code() > 0


def test_install_needs_adb(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(build_apk.shutil, "which", lambda _name: None)
    with pytest.raises(build_apk.BuildError):
        build_apk.install(tmp_path / "a.apk")


def test_install_calls_adb(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    seen: list[list[str]] = []
    monkeypatch.setattr(build_apk.shutil, "which", lambda name: f"/bin/{name}")
    monkeypatch.setattr(
        build_apk, "run", lambda cmd, cwd, env=None: seen.append(list(cmd))
    )
    build_apk.install(tmp_path / "a.apk")
    assert seen == [["adb", "install", "-r", str(tmp_path / "a.apk")]]


def test_main_install_flag(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    apk = tmp_path / "a.apk"
    installed: list[Path] = []
    monkeypatch.setattr(build_apk, "build", lambda release=False: [apk])
    monkeypatch.setattr(build_apk, "install", installed.append)
    assert build_apk.main(["--install"]) == 0
    assert installed == [apk]


def test_main_builds_without_installing(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    installed: list[Path] = []
    seen: list[bool] = []

    def fake_build(release: bool = False) -> list[Path]:
        seen.append(release)
        return [tmp_path / "a.apk"]

    monkeypatch.setattr(build_apk, "build", fake_build)
    monkeypatch.setattr(build_apk, "install", installed.append)
    assert build_apk.main([]) == 0
    assert build_apk.main(["--release"]) == 0
    assert not installed
    assert seen == [False, True]


def test_run_passes_extra_environment(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    seen: dict[str, Any] = {}

    def fake(*_a: Any, **kwargs: Any) -> CompletedProcess[str]:
        seen.update(kwargs)
        return CompletedProcess([], 0)

    monkeypatch.setattr(build_apk.subprocess, "run", fake)
    build_apk.run(["anything"], tmp_path, {"EXTRA": "1"})
    assert seen["env"]["EXTRA"] == "1"
    assert "PATH" in seen["env"]


def test_runs_as_a_script(monkeypatch: pytest.MonkeyPatch) -> None:
    # An empty PATH and no SDK make the script stop at the toolchain check.
    monkeypatch.setenv("PATH", "")
    monkeypatch.delenv("ANDROID_HOME", raising=False)
    monkeypatch.delenv("ANDROID_SDK_ROOT", raising=False)
    monkeypatch.setattr(sys, "argv", ["build_apk.py"])
    with pytest.raises(SystemExit) as exit_info:
        runpy.run_path(build_apk.__file__, run_name="__main__")
    assert exit_info.value.code == 1
