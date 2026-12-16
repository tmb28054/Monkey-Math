"""Record a child reading the voice script, one sentence at a time.

Usage:
    python scripts/record_voice.py [--script FILE] [--out DIR]

Each kept sentence is saved as ``uttNNNN.wav`` (mono, 16-bit, 22050 Hz) and
listed in ``metadata.csv`` as ``uttNNNN.wav|text``, the format Piper trains
from. Stop at any time; the next run carries on with the first sentence not
yet recorded.

The recordings are personal data. They go to ``~/.monkeymath/voice/`` by
default (override with ``--out`` or ``MONKEYMATH_VOICE_DIR``), outside the
public repository, and must never be committed.
"""

from __future__ import annotations

import argparse
import array
import logging
import os
import sys
import wave
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from types import ModuleType

import voice_audio

LOG = logging.getLogger("record_voice")

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SCRIPT = ROOT / "docs" / "voice" / "recording-script.txt"
SAMPLE_RATE = voice_audio.SAMPLE_RATE
METADATA = "metadata.csv"

# Level checks, as a fraction of full scale.
TOO_QUIET = 0.05
CLIPPED = 0.99
MIN_SECONDS = 0.5


def default_out_dir(env: dict[str, str] | None = None) -> Path:
    """Where recordings go: MONKEYMATH_VOICE_DIR or ~/.monkeymath/voice.

    Args:
        env: Environment variables, defaults to ``os.environ``.

    Returns:
        The output folder.
    """
    env = dict(os.environ) if env is None else env
    if env.get("MONKEYMATH_VOICE_DIR"):
        return Path(env["MONKEYMATH_VOICE_DIR"])
    return Path.home() / ".monkeymath" / "voice"


def clip_name(index: int) -> str:
    """File name for the sentence on line ``index`` (counting from 1)."""
    return f"utt{index:04d}.wav"


@dataclass(frozen=True)
class Check:
    """What the level check found in one recording."""

    seconds: float
    peak: float

    def problems(self) -> list[str]:
        """Human-readable warnings. Empty when the take looks fine."""
        found = []
        if self.seconds < MIN_SECONDS:
            found.append("That was very short. Did the recording catch it?")
        if self.peak < TOO_QUIET:
            found.append("Very quiet. Move closer to the microphone.")
        if self.peak >= CLIPPED:
            found.append("Too loud, the sound is distorted. Move back a little.")
        return found


def check(audio: bytes) -> Check:
    """Measure the length and loudest point of a recording.

    Args:
        audio: Mono 16-bit PCM.

    Returns:
        Its length in seconds and peak as a fraction of full scale.
    """
    samples = array.array("h", audio)
    peak = max((abs(s) for s in samples), default=0) / 32768
    return Check(seconds=len(samples) / SAMPLE_RATE, peak=peak)


def write_wav(path: Path, audio: bytes) -> None:
    """Save mono 16-bit PCM at SAMPLE_RATE as a WAV file."""
    with wave.Wave_write(str(path)) as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SAMPLE_RATE)
        out.writeframes(audio)


def load_done(out_dir: Path) -> dict[str, str]:
    """Clips already kept, from metadata.csv, whose WAV files still exist.

    Args:
        out_dir: The recordings folder.

    Returns:
        File name to sentence text.
    """
    meta = out_dir / METADATA
    if not meta.exists():
        return {}
    done = {}
    for row in meta.read_text(encoding="utf-8").splitlines():
        name, _, text = row.partition("|")
        if text and (out_dir / name).exists():
            done[name] = text
    return done


def save_metadata(out_dir: Path, done: dict[str, str]) -> None:
    """Rewrite metadata.csv in file order."""
    rows = [f"{name}|{done[name]}" for name in sorted(done)]
    (out_dir / METADATA).write_text("\n".join(rows) + "\n", encoding="utf-8")


def recorded_minutes(out_dir: Path, done: dict[str, str]) -> float:
    """Total length of the kept clips in minutes."""
    frames = 0
    for name in done:
        with wave.open(str(out_dir / name)) as clip:
            frames += clip.getnframes()
    return frames / SAMPLE_RATE / 60


class Quit(Exception):
    """The reader asked to stop."""


def take(
    text: str,
    ask: Callable[[str], str],
    audio: ModuleType,
) -> bytes | None:
    """Record one sentence until the reader keeps or skips it.

    Args:
        text: The sentence to read.
        ask: Shows a prompt and returns the typed answer, like ``input``.
        audio: Module with ``record`` and ``play`` (voice_audio, or a fake).

    Returns:
        The kept audio, or None when the sentence is skipped.

    Raises:
        Quit: When the reader types q.
    """
    while True:
        print(f"\n    {text}\n")
        answer = ask("Enter = record, s = skip, q = quit: ").strip().lower()
        if answer == "q":
            raise Quit
        if answer == "s":
            return None
        clip = audio.record(lambda: ask("Recording... press Enter to stop."))
        for problem in check(clip).problems():
            print(f"  ! {problem}")
        while True:
            choice = ask("Enter = keep, p = play, r = redo, q = quit: ")
            choice = choice.strip().lower()
            if choice == "p":
                audio.play(clip)
            elif choice == "q":
                raise Quit
            elif choice == "r":
                break
            else:
                return clip


def session(
    sentences: list[str],
    out_dir: Path,
    ask: Callable[[str], str],
    audio: ModuleType,
) -> dict[str, str]:
    """Go through every sentence not yet recorded.

    Args:
        sentences: The script, one sentence per entry.
        out_dir: Where clips and metadata.csv are saved.
        ask: Prompt function, like ``input``.
        audio: Module with ``record`` and ``play``.

    Returns:
        Every kept clip, file name to text.
    """
    out_dir.mkdir(parents=True, exist_ok=True)
    done = load_done(out_dir)
    total = len(sentences)
    for index, text in enumerate(sentences, start=1):
        name = clip_name(index)
        if name in done:
            continue
        print(f"\n[{len(done) + 1} of {total}]")
        try:
            clip = take(text, ask, audio)
        except Quit:
            break
        if clip is not None:
            write_wav(out_dir / name, clip)
            done[name] = text
            # Saved after every clip, so nothing is lost if the window closes.
            save_metadata(out_dir, done)
    return done


def main(
    argv: list[str] | None = None,
    ask: Callable[[str], str] = input,
    audio: ModuleType = voice_audio,
) -> int:
    """Run a recording session.

    Args:
        argv: Command-line arguments, without the program name.
        ask: Prompt function, like ``input``.
        audio: Module with ``record`` and ``play``.

    Returns:
        The process exit code.
    """
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--script", type=Path, default=DEFAULT_SCRIPT)
    parser.add_argument("--out", type=Path, default=None)
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    out_dir = args.out or default_out_dir()
    sentences = [
        line.strip()
        for line in args.script.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    LOG.info("Saving to %s", out_dir)
    done = session(sentences, out_dir, ask, audio)
    LOG.info(
        "Kept %d of %d sentences, %.1f minutes of audio.",
        len(done),
        len(sentences),
        recorded_minutes(out_dir, done),
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
