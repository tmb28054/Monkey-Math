"""Download and unpack the Kokoro voice and the sherpa-onnx engine for the app.

Usage:
    python scripts/fetch_voice.py

The files are too large for git, so the build fetches them once into a cache
(``~/.cache/oban-learns-math``, or ``OBAN_VOICE_CACHE``), checks their SHA-256,
and unpacks what the app needs into ``app/modules/kokoro-voice/android``:

- ``libs/sherpa-onnx-classes.jar`` and ``libs/jni/<abi>/libsherpa-onnx-jni.so``
  (ARM only: Fire tablets and phones; other devices use the tablet's voice),
- ``voice-assets/kokoro/``: the int8 Kokoro model, its voices, tokens, US
  English lexicon, and the English part of espeak-ng's data.

Licences: sherpa-onnx and Kokoro are Apache-2.0, espeak-ng is GPL-3.0. See
docs/third-party-notices.md.
"""

from __future__ import annotations

import hashlib
import logging
import os
import shutil
import sys
import tarfile
import urllib.request
import zipfile
from dataclasses import dataclass
from pathlib import Path

LOG = logging.getLogger("fetch_voice")

ROOT = Path(__file__).resolve().parent.parent
MODULE = ROOT / "app" / "modules" / "kokoro-voice" / "android"
ABIS = ("arm64-v8a", "armeabi-v7a")
MODEL_FILES = ("model.int8.onnx", "voices.bin", "tokens.txt", "lexicon-us-en.txt")
MODEL_DIR = "kokoro-int8-multi-lang-v1_0"


@dataclass(frozen=True)
class Download:
    """A release file and the checksum it must have."""

    url: str
    name: str
    sha256: str


ENGINE = Download(
    url="https://github.com/k2-fsa/sherpa-onnx/releases/download/v1.13.8/"
    "sherpa-onnx-static-link-onnxruntime-1.13.8.aar",
    name="sherpa-onnx-static-link-onnxruntime-1.13.8.aar",
    sha256="b22c3fc1b6a45666d28892bb2f7694beeb77a8362d7ebd77c1a5431ec9435471",
)
MODEL = Download(
    url="https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/"
    "kokoro-int8-multi-lang-v1_0.tar.bz2",
    name="kokoro-int8-multi-lang-v1_0.tar.bz2",
    sha256="72c347230107ef8a31098ec4d468a605244beef5f1ed00db97efa13518800653",
)


class FetchError(Exception):
    """A download failed or did not match its checksum."""


def cache_dir(env: dict[str, str] | None = None) -> Path:
    """Where downloads are kept between builds."""
    env = dict(os.environ) if env is None else env
    if env.get("OBAN_VOICE_CACHE"):
        return Path(env["OBAN_VOICE_CACHE"])
    return Path.home() / ".cache" / "oban-learns-math"


def sha256_of(path: Path) -> str:
    """SHA-256 of a file, in hex."""
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def fetch(item: Download, cache: Path) -> Path:
    """Return the cached file, downloading it first if needed.

    Args:
        item: What to fetch.
        cache: The download cache folder.

    Returns:
        Path of the verified file.

    Raises:
        FetchError: If the download fails or the checksum is wrong.
    """
    cache.mkdir(parents=True, exist_ok=True)
    target = cache / item.name
    if target.exists() and sha256_of(target) == item.sha256:
        return target
    partial = target.with_suffix(target.suffix + ".part")
    LOG.info("Downloading %s", item.url)
    try:
        # Fixed https URLs from this file only.
        with urllib.request.urlopen(item.url, timeout=60) as response:  # nosec B310
            with partial.open("wb") as out:
                shutil.copyfileobj(response, out)
    except OSError as err:
        raise FetchError(f"download failed: {item.url}: {err}") from err
    if sha256_of(partial) != item.sha256:
        partial.unlink()
        raise FetchError(f"checksum mismatch for {item.name}")
    partial.replace(target)
    return target


def unpack_engine(aar: Path, module: Path) -> None:
    """Copy the Kotlin classes and the ARM native libraries out of the AAR."""
    libs = module / "libs"
    shutil.rmtree(libs, ignore_errors=True)
    libs.mkdir(parents=True)
    with zipfile.ZipFile(aar) as archive:
        (libs / "sherpa-onnx-classes.jar").write_bytes(archive.read("classes.jar"))
        for abi in ABIS:
            name = f"jni/{abi}/libsherpa-onnx-jni.so"
            out = libs / name
            out.parent.mkdir(parents=True)
            out.write_bytes(archive.read(name))


def wanted(member: str) -> str | None:
    """Where a file from the model archive goes, or None to leave it out.

    Only US English is spoken, so other languages' espeak-ng dictionaries and
    the Chinese files are dropped (about 16 MB).
    """
    prefix = f"{MODEL_DIR}/"
    if not member.startswith(prefix):
        return None
    rel = member[len(prefix) :]
    if rel in MODEL_FILES:
        return rel
    if rel.startswith("espeak-ng-data/"):
        name = rel.rsplit("/", 1)[-1]
        if name.endswith("_dict") and name != "en_dict":
            return None
        return rel
    return None


def unpack_model(archive_path: Path, module: Path) -> None:
    """Extract the needed model files into the module's asset folder."""
    assets = module / "voice-assets" / "kokoro"
    shutil.rmtree(assets, ignore_errors=True)
    assets.mkdir(parents=True)
    with tarfile.open(archive_path, "r:bz2") as archive:
        for member in archive.getmembers():
            rel = wanted(member.name) if member.isfile() else None
            if rel is None:
                continue
            out = assets / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            source = archive.extractfile(member)
            # isfile() members always have data, so this never fails.
            assert source is not None  # nosec B101
            with source, out.open("wb") as handle:
                shutil.copyfileobj(source, handle)
    missing = [name for name in MODEL_FILES if not (assets / name).exists()]
    if missing or not (assets / "espeak-ng-data" / "en_dict").exists():
        raise FetchError(f"model archive is missing files: {missing or ['en_dict']}")


def install(cache: Path | None = None, module: Path = MODULE) -> None:
    """Fetch both downloads and unpack them into the native module.

    Args:
        cache: Download cache, defaults to ``cache_dir()``.
        module: The module's android folder.

    Raises:
        FetchError: If a download fails or is incomplete.
    """
    cache = cache_dir() if cache is None else cache
    unpack_engine(fetch(ENGINE, cache), module)
    unpack_model(fetch(MODEL, cache), module)
    LOG.info("Kokoro voice ready in %s", module)


def main(argv: list[str] | None = None) -> int:
    """Install the voice files. Returns the process exit code."""
    del argv  # No options.
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    try:
        install()
    except FetchError as err:
        LOG.error("Could not fetch the voice: %s", err)
        code = 1
    else:
        code = 0
    return code


if __name__ == "__main__":
    sys.exit(main())
