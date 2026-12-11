"""Generate the app's short sound effects as WAV files.

Usage:
    python scripts/make_sounds.py [output_dir]

The sounds are simple synthesised tones, so there are no licensing questions.
Replace the files in ``app/assets/sounds`` with recorded audio at any time.
"""

from __future__ import annotations

import math
import struct
import sys
import wave
from pathlib import Path

SAMPLE_RATE = 22050
ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "app" / "assets" / "sounds"

# Note name to frequency in Hz.
NOTES = {
    "C4": 261.63,
    "E4": 329.63,
    "G4": 392.00,
    "A4": 440.00,
    "C5": 523.25,
    "E5": 659.25,
    "G5": 783.99,
    "C6": 1046.50,
}

# Each sound is a list of (note, seconds) played one after another.
SOUNDS: dict[str, list[tuple[str, float]]] = {
    "tap": [("A4", 0.05)],
    "hop": [("E5", 0.07)],
    "correct": [("C5", 0.10), ("E5", 0.10), ("G5", 0.18)],
    "oops": [("G4", 0.16), ("E4", 0.22)],
    "complete": [
        ("C5", 0.12),
        ("E5", 0.12),
        ("G5", 0.12),
        ("C6", 0.12),
        ("G5", 0.10),
        ("C6", 0.30),
    ],
    "bell": [("C6", 0.10), ("G5", 0.45)],
}
# Cartoon sounds that glide from one pitch to another: (start Hz, end Hz, seconds).
SWEEPS: dict[str, tuple[float, float, float]] = {
    "boing": (180.0, 620.0, 0.22),
    "pop": (1100.0, 330.0, 0.07),
}


def tone(freq: float, seconds: float, volume: float = 0.45) -> list[int]:
    """Synthesise one note with a soft attack and release.

    Args:
        freq: Frequency in Hz.
        seconds: Length of the note.
        volume: Peak amplitude from 0 to 1.

    Returns:
        16-bit PCM samples.
    """
    count = int(SAMPLE_RATE * seconds)
    fade = max(1, int(SAMPLE_RATE * 0.01))
    samples: list[int] = []
    for i in range(count):
        envelope = min(1.0, i / fade, (count - i) / fade)
        wave_value = math.sin(2 * math.pi * freq * i / SAMPLE_RATE)
        wave_value += 0.3 * math.sin(4 * math.pi * freq * i / SAMPLE_RATE)
        samples.append(int(32767 * volume * envelope * wave_value / 1.3))
    return samples


def sweep(start: float, end: float, seconds: float, volume: float = 0.5) -> list[int]:
    """Synthesise a glide from one pitch to another that fades out, like a cartoon boing.

    Args:
        start: Frequency in Hz at the beginning.
        end: Frequency in Hz at the end.
        seconds: Length of the sound.
        volume: Peak amplitude from 0 to 1.

    Returns:
        16-bit PCM samples.
    """
    count = int(SAMPLE_RATE * seconds)
    fade = max(1, int(SAMPLE_RATE * 0.005))
    samples: list[int] = []
    phase = 0.0
    for i in range(count):
        freq = start + (end - start) * i / count
        phase += 2 * math.pi * freq / SAMPLE_RATE
        envelope = min(1.0, i / fade) * (1 - i / count)
        samples.append(int(32767 * volume * envelope * math.sin(phase)))
    return samples


def render(notes: list[tuple[str, float]]) -> list[int]:
    """Join notes into one sample list.

    Args:
        notes: Pairs of note name and length in seconds.

    Returns:
        16-bit PCM samples.

    Raises:
        KeyError: If a note name is unknown.
    """
    samples: list[int] = []
    for name, seconds in notes:
        samples.extend(tone(NOTES[name], seconds))
    return samples


def write_wav(path: Path, samples: list[int]) -> None:
    """Write mono 16-bit samples as a WAV file.

    Args:
        path: Destination file.
        samples: 16-bit PCM samples.
    """
    with wave.Wave_write(str(path)) as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SAMPLE_RATE)
        out.writeframes(struct.pack(f"<{len(samples)}h", *samples))


def main(argv: list[str] | None = None) -> int:
    """Write every sound to the output directory.

    Args:
        argv: Optional list holding the output directory.

    Returns:
        Process exit code.
    """
    args = sys.argv[1:] if argv is None else argv
    out_dir = Path(args[0]) if args else DEFAULT_OUT
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, notes in SOUNDS.items():
        write_wav(out_dir / f"{name}.wav", render(notes))
    for name, (start, end, seconds) in SWEEPS.items():
        write_wav(out_dir / f"{name}.wav", sweep(start, end, seconds))
    return 0


if __name__ == "__main__":
    sys.exit(main())
