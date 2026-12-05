"""Tests for scripts/release_key.py."""

from __future__ import annotations

import json
import runpy
import shutil
import stat
import sys
from pathlib import Path
from subprocess import CompletedProcess
from typing import Any

import pytest

import release_key

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring

REAL_KEYTOOL = shutil.which("keytool") or ""


def _fake_run(calls: list[dict[str, Any]], returncode: int = 0, stdout: str = ""):
    def run(cmd: list[str], **kwargs: Any) -> CompletedProcess[str]:
        calls.append({"cmd": cmd, **kwargs})
        if "-genkeypair" in cmd and returncode == 0:
            Path(cmd[cmd.index("-keystore") + 1]).write_bytes(b"jks")
        return CompletedProcess(cmd, returncode, stdout, "boom")

    return run


@pytest.fixture(name="folder")
def folder_fixture(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    folder = tmp_path / "keys"
    monkeypatch.setenv("MONKEYMATH_KEY_DIR", str(folder))
    monkeypatch.setattr(release_key, "keytool", lambda: "/jdk/bin/keytool")
    return folder


@pytest.mark.smoke
def test_smoke_create_then_load(folder: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[dict[str, Any]] = []
    monkeypatch.setattr(release_key.subprocess, "run", _fake_run(calls))
    made = release_key.create()
    loaded = release_key.load()
    assert loaded == made
    assert made.alias == "monkeymath"
    assert len(made.password) >= 30
    cmd = calls[0]["cmd"]
    assert cmd[:2] == ["/jdk/bin/keytool", "-genkeypair"]
    # The password goes through the environment, never on the command line.
    assert made.password not in " ".join(cmd)
    assert calls[0]["env"]["MONKEYMATH_STORE_PASSWORD"] == made.password
    assert stat.S_IMODE((folder / "signing.json").stat().st_mode) == 0o600
    assert stat.S_IMODE(folder.stat().st_mode) == 0o700


def test_never_replaces_an_existing_key(
    folder: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(release_key.subprocess, "run", _fake_run([]))
    release_key.create(folder)
    with pytest.raises(release_key.SigningError, match="already exists"):
        release_key.create()


def test_reports_keytool_failure(folder: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(release_key.subprocess, "run", _fake_run([], returncode=1))
    with pytest.raises(release_key.SigningError, match="keytool failed: boom"):
        release_key.create(folder)
    assert not (folder / "signing.json").exists()


def test_load_explains_what_is_missing(folder: Path) -> None:
    with pytest.raises(release_key.SigningError, match="release_key.py create"):
        release_key.load()
    folder.mkdir()
    (folder / "signing.json").write_text("not json", encoding="utf-8")
    with pytest.raises(release_key.SigningError, match="damaged"):
        release_key.load()
    (folder / "signing.json").write_text(json.dumps({"alias": "a"}), encoding="utf-8")
    with pytest.raises(release_key.SigningError, match="damaged"):
        release_key.load()
    settings = {"keystore": "gone.jks", "alias": "a", "password": "p"}
    (folder / "signing.json").write_text(json.dumps(settings), encoding="utf-8")
    with pytest.raises(release_key.SigningError, match="is missing"):
        release_key.load()


def test_fingerprint(folder: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    signing = release_key.Signing(folder / "k.jks", "monkeymath", "pw")
    calls: list[dict[str, Any]] = []
    out = "Alias name: monkeymath\n\t SHA256: AB:CD:EF\n"
    monkeypatch.setattr(release_key.subprocess, "run", _fake_run(calls, stdout=out))
    assert release_key.fingerprint(signing) == "AB:CD:EF"
    assert "pw" not in " ".join(calls[0]["cmd"])
    monkeypatch.setattr(release_key.subprocess, "run", _fake_run([], stdout="nothing"))
    with pytest.raises(release_key.SigningError, match="Cannot read"):
        release_key.fingerprint(signing)


def test_key_dir_defaults_to_home(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("MONKEYMATH_KEY_DIR", raising=False)
    assert release_key.key_dir() == Path.home() / ".monkeymath"


def test_keytool_prefers_java_home(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    (tmp_path / "bin").mkdir()
    (tmp_path / "bin" / "keytool").write_text("", encoding="utf-8")
    monkeypatch.setenv("JAVA_HOME", str(tmp_path))
    assert release_key.keytool() == str(tmp_path / "bin" / "keytool")
    monkeypatch.setenv("JAVA_HOME", str(tmp_path / "nojdk"))
    monkeypatch.setattr(release_key.shutil, "which", lambda _n: "/usr/bin/keytool")
    assert release_key.keytool() == "/usr/bin/keytool"
    monkeypatch.delenv("JAVA_HOME")
    monkeypatch.setattr(release_key.shutil, "which", lambda _n: None)
    with pytest.raises(release_key.SigningError, match="keytool was not found"):
        release_key.keytool()


def test_main_create_and_show(
    folder: Path, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level("INFO")
    out = "SHA256: 11:22\n"
    monkeypatch.setattr(release_key.subprocess, "run", _fake_run([], stdout=out))
    assert release_key.main(["create"]) == 0
    assert "Back up" in caplog.text
    caplog.clear()
    assert release_key.main(["show"]) == 0
    assert "SHA-256: 11:22" in caplog.text
    assert "Back up" not in caplog.text
    assert release_key.main(["create"]) == 1
    assert folder.exists()


def test_runs_as_a_script(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONKEYMATH_KEY_DIR", str(tmp_path / "none"))
    monkeypatch.setattr(sys, "argv", ["release_key.py", "show"])
    with pytest.raises(SystemExit) as exit_info:
        runpy.run_path(release_key.__file__, run_name="__main__")
    assert exit_info.value.code == 1


@pytest.mark.skipif(not REAL_KEYTOOL, reason="needs a JDK keytool")
def test_real_keytool_makes_a_working_key(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(release_key, "keytool", lambda: REAL_KEYTOOL)
    signing = release_key.create(tmp_path / "real")
    assert ":" in release_key.fingerprint(signing)
