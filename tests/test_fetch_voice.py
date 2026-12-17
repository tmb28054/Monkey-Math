"""Tests for scripts/fetch_voice.py, with small fake archives and no network."""

from __future__ import annotations

import hashlib
import io
import runpy
import sys
import tarfile
import urllib.request
import zipfile
from pathlib import Path

import pytest

import fetch_voice

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring


def fake_aar(path: Path) -> Path:
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("classes.jar", b"jar")
        for abi in ("arm64-v8a", "armeabi-v7a", "x86", "x86_64"):
            archive.writestr(f"jni/{abi}/libsherpa-onnx-jni.so", abi.encode())
    return path


def fake_model(path: Path, files: dict[str, bytes] | None = None) -> Path:
    base = fetch_voice.MODEL_DIR
    if files is None:
        files = {
            "model.int8.onnx": b"model",
            "voices.bin": b"voices",
            "tokens.txt": b"tokens",
            "lexicon-us-en.txt": b"lexicon",
            "lexicon-zh.txt": b"zh",
            "espeak-ng-data/en_dict": b"en",
            "espeak-ng-data/fr_dict": b"fr",
            "espeak-ng-data/phontab": b"phon",
            "espeak-ng-data/lang/gmw/en-US": b"lang",
        }
    with tarfile.open(path, "w:bz2") as archive:
        folder = tarfile.TarInfo(f"{base}/espeak-ng-data")
        folder.type = tarfile.DIRTYPE
        archive.addfile(folder)
        for rel, data in files.items():
            info = tarfile.TarInfo(f"{base}/{rel}")
            info.size = len(data)
            archive.addfile(info, io.BytesIO(data))
        other = tarfile.TarInfo("README.md")
        other.size = 2
        archive.addfile(other, io.BytesIO(b"hi"))
    return path


def download_for(path: Path) -> fetch_voice.Download:
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    return fetch_voice.Download(url=path.as_uri(), name=path.name, sha256=digest)


@pytest.mark.smoke
def test_smoke_installs_engine_and_model(tmp_path: Path) -> None:
    sources = tmp_path / "src"
    sources.mkdir()
    aar = fake_aar(sources / "engine.aar")
    model = fake_model(sources / "model.tar.bz2")
    module = tmp_path / "module"
    engine_dl, model_dl = download_for(aar), download_for(model)
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(fetch_voice, "ENGINE", engine_dl)
        patch.setattr(fetch_voice, "MODEL", model_dl)
        fetch_voice.install(cache=tmp_path / "cache", module=module)
    libs = module / "libs"
    assert (libs / "sherpa-onnx-classes.jar").read_bytes() == b"jar"
    assert sorted(p.parent.name for p in (libs / "jni").glob("*/*.so")) == [
        "arm64-v8a",
        "armeabi-v7a",
    ]
    assets = module / "voice-assets" / "kokoro"
    files = sorted(str(p.relative_to(assets)) for p in assets.rglob("*") if p.is_file())
    assert files == [
        "espeak-ng-data/en_dict",
        "espeak-ng-data/lang/gmw/en-US",
        "espeak-ng-data/phontab",
        "lexicon-us-en.txt",
        "model.int8.onnx",
        "tokens.txt",
        "voices.bin",
    ]


def test_fetch_uses_the_cache_and_checks_the_sum(tmp_path: Path) -> None:
    source = tmp_path / "file.bin"
    source.write_bytes(b"data")
    item = download_for(source)
    cache = tmp_path / "cache"
    first = fetch_voice.fetch(item, cache)
    assert first.read_bytes() == b"data"
    source.unlink()  # A second call must not download again.
    assert fetch_voice.fetch(item, cache) == first
    bad = fetch_voice.Download(url=first.as_uri(), name="other.bin", sha256="0" * 64)
    with pytest.raises(fetch_voice.FetchError, match="checksum"):
        fetch_voice.fetch(bad, cache)
    assert not (cache / "other.bin.part").exists()


def test_fetch_reports_a_failed_download(tmp_path: Path) -> None:
    gone = fetch_voice.Download(
        url=(tmp_path / "missing").as_uri(), name="missing", sha256="0" * 64
    )
    with pytest.raises(fetch_voice.FetchError, match="download failed"):
        fetch_voice.fetch(gone, tmp_path / "cache")


def test_model_without_required_files_is_rejected(tmp_path: Path) -> None:
    archive = fake_model(tmp_path / "m.tar.bz2", {"voices.bin": b"v"})
    with pytest.raises(fetch_voice.FetchError, match="missing"):
        fetch_voice.unpack_model(archive, tmp_path / "module")


def test_model_without_english_dictionary_is_rejected(tmp_path: Path) -> None:
    files = {name: b"x" for name in fetch_voice.MODEL_FILES}
    archive = fake_model(tmp_path / "m.tar.bz2", files)
    with pytest.raises(fetch_voice.FetchError, match="en_dict"):
        fetch_voice.unpack_model(archive, tmp_path / "module")


def test_cache_dir(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    assert fetch_voice.cache_dir({"OBAN_VOICE_CACHE": str(tmp_path)}) == tmp_path
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    assert fetch_voice.cache_dir({}) == tmp_path / ".cache" / "oban-learns-math"
    monkeypatch.delenv("OBAN_VOICE_CACHE", raising=False)
    assert fetch_voice.cache_dir() == tmp_path / ".cache" / "oban-learns-math"


def test_main_reports_errors(monkeypatch: pytest.MonkeyPatch) -> None:
    def broken() -> None:
        raise fetch_voice.FetchError("no network")

    monkeypatch.setattr(fetch_voice, "install", broken)
    assert fetch_voice.main([]) == 1
    monkeypatch.setattr(fetch_voice, "install", lambda: None)
    assert fetch_voice.main() == 0


def test_runs_as_a_script(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setenv("OBAN_VOICE_CACHE", str(tmp_path / "cache"))
    monkeypatch.setattr(sys, "argv", ["fetch_voice.py"])

    def offline(*_args: object, **_kwargs: object) -> None:
        raise OSError("offline")

    # No network in tests: the download fails and the script exits with 1.
    monkeypatch.setattr(urllib.request, "urlopen", offline)
    with pytest.raises(SystemExit) as stop:
        runpy.run_path(str(Path(fetch_voice.__file__)), run_name="__main__")
    assert stop.value.code == 1
