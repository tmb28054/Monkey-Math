"""Tests for scripts/voice_audio.py, with a fake sounddevice module."""

from __future__ import annotations

import sys
import types
from collections.abc import Callable

import pytest

import voice_audio

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring


class FakeInput:
    """Stands in for sounddevice.RawInputStream."""

    def __init__(self, callback: Callable[..., None], **settings: object) -> None:
        self.callback = callback
        self.settings = settings

    def __enter__(self) -> FakeInput:
        FAKE_LOG.append(("input", self.settings))
        self.callback(b"\x01\x00", 1, None, None)
        self.callback(b"\x02\x00", 1, None, None)
        return self

    def __exit__(self, *_exc: object) -> None:
        FAKE_LOG.append(("closed", {}))


class FakeOutput:
    """Stands in for sounddevice.RawOutputStream."""

    def __init__(self, **settings: object) -> None:
        self.settings = settings

    def __enter__(self) -> FakeOutput:
        return self

    def __exit__(self, *_exc: object) -> None:
        return None

    def write(self, data: bytes) -> None:
        FAKE_LOG.append(("write", {"data": data, **self.settings}))


FAKE_LOG: list[tuple[str, dict[str, object]]] = []


@pytest.fixture(name="fake_sounddevice")
def fixture_fake_sounddevice(monkeypatch: pytest.MonkeyPatch) -> None:
    FAKE_LOG.clear()
    module = types.ModuleType("sounddevice")
    module.RawInputStream = FakeInput  # type: ignore[attr-defined]
    module.RawOutputStream = FakeOutput  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "sounddevice", module)


@pytest.mark.smoke
@pytest.mark.usefixtures("fake_sounddevice")
def test_smoke_records_until_stopped() -> None:
    stops = []
    audio = voice_audio.record(lambda: stops.append("stop"))
    assert audio == b"\x01\x00\x02\x00"
    assert stops == ["stop"]
    kind, settings = FAKE_LOG[0]
    assert kind == "input"
    assert settings == {"samplerate": 22050, "channels": 1, "dtype": "int16"}
    assert FAKE_LOG[-1][0] == "closed"


@pytest.mark.usefixtures("fake_sounddevice")
def test_plays_audio() -> None:
    voice_audio.play(b"\x05\x00")
    settings = {"samplerate": 22050, "channels": 1, "dtype": "int16"}
    assert FAKE_LOG == [("write", {"data": b"\x05\x00", **settings})]
