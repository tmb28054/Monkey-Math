"""Tests for scripts/voice_script.py."""

from __future__ import annotations

import runpy
import sys
from pathlib import Path

import pytest

import voice_script

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring


@pytest.mark.smoke
def test_smoke_writes_the_script(tmp_path: Path) -> None:
    lines = tmp_path / "lines.txt"
    lines.write_text(
        "Good job!\n3 plus 4\n\n12 minus 5\nGood job!\n", encoding="utf-8"
    )
    out = tmp_path / "voice" / "script.txt"
    assert voice_script.main([str(lines), str(out), "--count", "2"]) == 0
    assert out.read_text(encoding="utf-8") == "Good job!\nThree plus four\n"


@pytest.mark.parametrize(
    ("n", "words"),
    [
        (0, "zero"),
        (7, "seven"),
        (19, "nineteen"),
        (20, "twenty"),
        (45, "forty-five"),
        (100, "one hundred"),
        (216, "two hundred sixteen"),
        (1000, "one thousand"),
        (2025, "two thousand twenty-five"),
        (9999, "nine thousand nine hundred ninety-nine"),
    ],
)
def test_number_words(n: int, words: str) -> None:
    assert voice_script.number_words(n) == words


@pytest.mark.parametrize("n", [-1, 10000])
def test_number_words_rejects_out_of_range(n: int) -> None:
    with pytest.raises(ValueError):
        voice_script.number_words(n)


def test_spell_numbers_in_a_sentence() -> None:
    text = "What number is missing? 40, 48, blank"
    assert voice_script.spell_numbers(text) == (
        "What number is missing? forty, forty-eight, blank"
    )


def test_even_sample() -> None:
    items = [str(i) for i in range(10)]
    assert voice_script.even_sample(items, 0) == []
    assert voice_script.even_sample(items, 20) == items
    assert voice_script.even_sample(items, 5) == ["0", "2", "4", "6", "8"]


def test_build_keeps_fixed_lines_first_and_capitalises() -> None:
    lines = [
        "6 bananas are left.",
        "Nice  work!",
        "nice work!",
        "",
        "2 plus 2",
        "Hi Pip!",
    ]
    assert voice_script.build(lines, count=3) == [
        "Nice work!",
        "Hi Pip!",
        "Six bananas are left.",
    ]


def test_build_with_more_fixed_lines_than_wanted() -> None:
    assert voice_script.build(["A.", "B.", "C.", "1 plus 1"], count=2) == ["A.", "B."]


def test_runs_as_a_script(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    lines = tmp_path / "lines.txt"
    lines.write_text("Hello.\n", encoding="utf-8")
    out = tmp_path / "s.txt"
    monkeypatch.setattr(sys, "argv", ["voice_script.py", str(lines), str(out)])
    with pytest.raises(SystemExit) as stop:
        runpy.run_path(str(Path(voice_script.__file__)), run_name="__main__")
    assert stop.value.code == 0
    assert out.read_text(encoding="utf-8") == "Hello.\n"
