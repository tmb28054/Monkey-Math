"""Tests for scripts/make_sounds.py."""

from __future__ import annotations

import runpy
import sys
import wave
from pathlib import Path

import pytest

import make_sounds

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring


@pytest.mark.smoke
def test_smoke_writes_every_sound(tmp_path: Path) -> None:
    assert make_sounds.main([str(tmp_path)]) == 0
    names = sorted(p.stem for p in tmp_path.glob("*.wav"))
    assert names == sorted([*make_sounds.SOUNDS, *make_sounds.SWEEPS])
    with wave.open(str(tmp_path / "correct.wav")) as clip:
        assert clip.getnchannels() == 1
        assert clip.getsampwidth() == 2
        assert clip.getframerate() == make_sounds.SAMPLE_RATE
        assert clip.getnframes() > 0


def test_tone_length_and_range() -> None:
    samples = make_sounds.tone(440.0, 0.1)
    assert len(samples) == int(make_sounds.SAMPLE_RATE * 0.1)
    assert max(abs(s) for s in samples) < 32767
    assert samples[0] == 0


def test_sweep_glides_and_fades_out() -> None:
    samples = make_sounds.sweep(200.0, 600.0, 0.2)
    assert len(samples) == int(make_sounds.SAMPLE_RATE * 0.2)
    assert samples[0] == 0
    assert max(abs(s) for s in samples) < 32767
    assert max(abs(s) for s in samples[-50:]) < max(abs(s) for s in samples[:2000])


def test_cartoon_sounds_exist_and_are_short() -> None:
    assert {"bell", "boing", "pop"} <= {*make_sounds.SOUNDS, *make_sounds.SWEEPS}
    assert all(seconds < 1.0 for _, _, seconds in make_sounds.SWEEPS.values())


def test_render_joins_notes() -> None:
    samples = make_sounds.render([("C4", 0.1), ("E4", 0.1)])
    assert len(samples) == 2 * int(make_sounds.SAMPLE_RATE * 0.1)


def test_unknown_note_raises() -> None:
    with pytest.raises(KeyError):
        make_sounds.render([("H9", 0.1)])


def test_sounds_are_short() -> None:
    for notes in make_sounds.SOUNDS.values():
        assert sum(seconds for _, seconds in notes) < 1.5


def test_runs_as_a_script(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(sys, "argv", ["make_sounds.py", str(tmp_path)])
    with pytest.raises(SystemExit) as exit_info:
        runpy.run_path(make_sounds.__file__, run_name="__main__")
    assert exit_info.value.code == 0
    assert (tmp_path / "tap.wav").exists()
