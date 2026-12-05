"""Tests for scripts/build_apk.py. No real build tools are run."""

from __future__ import annotations

import runpy
import sys
from pathlib import Path
from subprocess import CompletedProcess
from typing import Any

import pytest

import build_apk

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


def test_find_apk(tmp_path: Path) -> None:
    with pytest.raises(build_apk.BuildError):
        build_apk.find_apk(tmp_path)
    out = tmp_path / "app" / "build" / "outputs" / "apk" / "release"
    out.mkdir(parents=True)
    (out / "app-release.apk").write_bytes(b"x")
    assert build_apk.find_apk(tmp_path).name == "app-release.apk"


def test_full_build_runs_steps_in_order(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    calls: list[tuple[Any, ...]] = []
    app = tmp_path / "app"
    apk_dir = app / "android" / "app" / "build" / "outputs" / "apk" / "release"
    apk_dir.mkdir(parents=True)
    (apk_dir / "app-release.apk").write_bytes(b"apk")
    monkeypatch.setattr(build_apk, "APP", app)
    monkeypatch.setattr(build_apk, "DIST", tmp_path / "dist")
    monkeypatch.setattr(build_apk, "APK_OUT", tmp_path / "dist" / "monkey-math.apk")
    monkeypatch.setattr(build_apk, "toolchain_problems", lambda *_a: [])
    monkeypatch.setattr(build_apk, "run", lambda cmd, cwd: calls.append((cmd[0], cwd)))
    out = build_apk.build()
    assert out.read_bytes() == b"apk"
    assert [c[0] for c in calls] == ["npm", "npx", "./gradlew"]


def test_install_needs_adb(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(build_apk.shutil, "which", lambda _name: None)
    with pytest.raises(build_apk.BuildError):
        build_apk.install(tmp_path / "a.apk")


def test_install_calls_adb(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    seen: list[list[str]] = []
    monkeypatch.setattr(build_apk.shutil, "which", lambda name: f"/bin/{name}")
    monkeypatch.setattr(build_apk, "run", lambda cmd, cwd: seen.append(list(cmd)))
    build_apk.install(tmp_path / "a.apk")
    assert seen == [["adb", "install", "-r", str(tmp_path / "a.apk")]]


def test_main_install_flag(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    apk = tmp_path / "a.apk"
    installed: list[Path] = []
    monkeypatch.setattr(build_apk, "build", lambda: apk)
    monkeypatch.setattr(build_apk, "install", installed.append)
    assert build_apk.main(["--install"]) == 0
    assert installed == [apk]


def test_main_builds_without_installing(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    installed: list[Path] = []
    monkeypatch.setattr(build_apk, "build", lambda: tmp_path / "a.apk")
    monkeypatch.setattr(build_apk, "install", installed.append)
    assert build_apk.main([]) == 0
    assert not installed


def test_run_uses_subprocess(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(
        build_apk.subprocess,
        "run",
        lambda *_a, **_k: CompletedProcess([], 0),
    )
    build_apk.run(["anything"], tmp_path)


def test_runs_as_a_script(monkeypatch: pytest.MonkeyPatch) -> None:
    # An empty PATH and no SDK make the script stop at the toolchain check.
    monkeypatch.setenv("PATH", "")
    monkeypatch.delenv("ANDROID_HOME", raising=False)
    monkeypatch.delenv("ANDROID_SDK_ROOT", raising=False)
    monkeypatch.setattr(sys, "argv", ["build_apk.py"])
    with pytest.raises(SystemExit) as exit_info:
        runpy.run_path(build_apk.__file__, run_name="__main__")
    assert exit_info.value.code == 1
