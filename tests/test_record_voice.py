"""Tests for scripts/record_voice.py, with a fake microphone."""

from __future__ import annotations

import runpy
import sys
import types
import wave
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest

import record_voice

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring

LOUD = (8000).to_bytes(2, "little", signed=True) * 22050  # one second, about 0.24 peak


class FakeAudio(types.ModuleType):
    """Stands in for voice_audio: hands out prepared takes."""

    def __init__(self, takes: list[bytes]) -> None:
        super().__init__("fake_audio")
        self.takes = list(takes)
        self.played: list[bytes] = []

    def record(self, wait_for_stop: Callable[[], object]) -> bytes:
        wait_for_stop()
        return self.takes.pop(0)

    def play(self, audio: bytes) -> None:
        self.played.append(audio)


def answers(*replies: str) -> Callable[[str], str]:
    """A prompt function that types the given replies in order."""
    queue: Iterator[str] = iter(replies)
    return lambda _prompt: next(queue)


def script(tmp_path: Path, *lines: str) -> Path:
    path = tmp_path / "script.txt"
    path.write_text("\n".join(lines) + "\n\n", encoding="utf-8")
    return path


@pytest.mark.smoke
def test_smoke_records_and_keeps_a_sentence(tmp_path: Path) -> None:
    out = tmp_path / "voice"
    audio = FakeAudio([LOUD])
    # Enter to record, Enter to stop, Enter to keep.
    code = record_voice.main(
        ["--script", str(script(tmp_path, "Good job!")), "--out", str(out)],
        ask=answers("", "", ""),
        audio=audio,
    )
    assert code == 0
    meta = (out / "metadata.csv").read_text(encoding="utf-8")
    assert meta == "utt0001.wav|Good job!\n"
    with wave.open(str(out / "utt0001.wav")) as clip:
        assert (clip.getnchannels(), clip.getsampwidth(), clip.getframerate()) == (
            1,
            2,
            22050,
        )
        assert clip.getnframes() == 22050


def test_play_redo_skip_and_resume(tmp_path: Path) -> None:
    out = tmp_path / "voice"
    path = script(tmp_path, "One.", "Two.", "Three.")
    first = FakeAudio([b"\x00\x00" * 100, LOUD])
    # One: record, stop, play, redo, record, stop, keep. Two: skip. Three: quit.
    record_voice.main(
        ["--script", str(path), "--out", str(out)],
        ask=answers("", "", "p", "r", "", "", "", "s", "q"),
        audio=first,
    )
    assert first.played == [b"\x00\x00" * 100]
    assert record_voice.load_done(out) == {"utt0001.wav": "One."}
    # The next session starts at Two; record it, then quit while reviewing Three.
    second = FakeAudio([LOUD, LOUD])
    record_voice.main(
        ["--script", str(path), "--out", str(out)],
        ask=answers("", "", "", "", "", "q"),
        audio=second,
    )
    assert record_voice.load_done(out) == {
        "utt0001.wav": "One.",
        "utt0002.wav": "Two.",
    }


def test_warns_about_short_quiet_and_loud_takes(
    capsys: pytest.CaptureFixture[str],
) -> None:
    quiet = record_voice.check(b"\x10\x00" * 100)
    assert quiet.seconds == pytest.approx(100 / 22050)
    assert len(quiet.problems()) == 2
    loud = record_voice.check((32767).to_bytes(2, "little", signed=True) * 22050)
    assert loud.problems() == ["Too loud, the sound is distorted. Move back a little."]
    assert not record_voice.check(LOUD).problems()
    assert record_voice.check(b"").peak == 0
    audio = FakeAudio([b"\x10\x00" * 100])
    assert record_voice.take("Hi.", answers("", "", "s"), audio) is not None
    assert "Very quiet" in capsys.readouterr().out


def test_skip_and_quit_before_recording() -> None:
    audio = FakeAudio([])
    assert record_voice.take("Hi.", answers("s"), audio) is None
    with pytest.raises(record_voice.Quit):
        record_voice.take("Hi.", answers("q"), audio)


def test_load_done_ignores_missing_files_and_bad_rows(tmp_path: Path) -> None:
    assert not record_voice.load_done(tmp_path)
    record_voice.write_wav(tmp_path / "utt0001.wav", LOUD)
    (tmp_path / "metadata.csv").write_text(
        "utt0001.wav|Kept.\nutt0002.wav|File gone.\nbroken row\n", encoding="utf-8"
    )
    done = record_voice.load_done(tmp_path)
    assert done == {"utt0001.wav": "Kept."}
    assert record_voice.recorded_minutes(tmp_path, done) == pytest.approx(1 / 60)


def test_default_out_dir(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    env = {"MONKEYMATH_VOICE_DIR": str(tmp_path)}
    assert record_voice.default_out_dir(env) == tmp_path
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    assert record_voice.default_out_dir({}) == tmp_path / ".monkeymath" / "voice"
    monkeypatch.delenv("MONKEYMATH_VOICE_DIR", raising=False)
    assert record_voice.default_out_dir() == tmp_path / ".monkeymath" / "voice"


def test_runs_as_a_script(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MONKEYMATH_VOICE_DIR", str(tmp_path / "voice"))
    path = script(tmp_path, "Hello.")
    monkeypatch.setattr(sys, "argv", ["record_voice.py", "--script", str(path)])
    monkeypatch.setattr("builtins.input", lambda _prompt="": "q")
    with pytest.raises(SystemExit) as stop:
        runpy.run_path(str(Path(record_voice.__file__)), run_name="__main__")
    assert stop.value.code == 0
    assert not (tmp_path / "voice" / "metadata.csv").exists()
