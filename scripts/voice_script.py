"""Build the sentence list a child reads aloud to train the custom voice.

Usage:
    python scripts/voice_script.py LINES_FILE [OUTPUT_FILE] [--count N]

``LINES_FILE`` holds one line the app speaks per line (praise, lessons,
questions, story problems). The output keeps every fixed line, then an even
sample of the rest, with numbers written as words so the reader says exactly
what the training text says. See docs/voice/README.md.
"""

from __future__ import annotations

import argparse
import logging
import re
import sys
from pathlib import Path

LOG = logging.getLogger("voice_script")

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "docs" / "voice" / "recording-script.txt"
DEFAULT_COUNT = 800

ONES = (
    "zero one two three four five six seven eight nine ten eleven twelve "
    "thirteen fourteen fifteen sixteen seventeen eighteen nineteen"
).split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()

# Lines with no digits come from fixed text (praise, the story, greetings),
# so they are always kept.
DIGIT = re.compile(r"\d")


def number_words(n: int) -> str:
    """Spell a whole number from 0 to 9999 in US English.

    Args:
        n: The number.

    Returns:
        The number in words, for example "two hundred sixteen".

    Raises:
        ValueError: If the number is negative or above 9999.
    """
    if not 0 <= n <= 9999:
        raise ValueError(f"cannot spell {n}")
    if n < 20:
        return ONES[n]
    if n < 100:
        tens, ones = divmod(n, 10)
        return TENS[tens] + (f"-{ONES[ones]}" if ones else "")
    if n < 1000:
        hundreds, rest = divmod(n, 100)
        words = f"{ONES[hundreds]} hundred"
        return f"{words} {number_words(rest)}" if rest else words
    thousands, rest = divmod(n, 1000)
    words = f"{ONES[thousands]} thousand"
    return f"{words} {number_words(rest)}" if rest else words


def spell_numbers(text: str) -> str:
    """Replace every whole number in a line with words.

    Args:
        text: A line that may contain digits.

    Returns:
        The same line with numbers spelled out.
    """
    return re.sub(r"\d+", lambda m: number_words(int(m.group())), text)


def even_sample(lines: list[str], count: int) -> list[str]:
    """Pick ``count`` lines spread evenly through ``lines``, keeping order.

    Args:
        lines: The lines to choose from.
        count: How many to keep.

    Returns:
        All lines when there are no more than ``count``, else an even sample.
    """
    if count <= 0:
        return []
    if len(lines) <= count:
        return list(lines)
    step = len(lines) / count
    return [lines[int(i * step)] for i in range(count)]


def build(lines: list[str], count: int = DEFAULT_COUNT) -> list[str]:
    """Choose and clean the sentences to record.

    Args:
        lines: Lines the app speaks, in any order, possibly repeated.
        count: Total number of sentences wanted.

    Returns:
        Unique sentences with numbers in words: every fixed line first, then
        an even sample of the lines that had numbers.
    """
    seen: set[str] = set()
    fixed: list[str] = []
    varied: list[str] = []
    for raw in lines:
        line = " ".join(raw.split())
        key = line.lower()
        if not line or key in seen:
            continue
        seen.add(key)
        (varied if DIGIT.search(line) else fixed).append(line)
    chosen = fixed[:count] + even_sample(varied, count - len(fixed))
    spelled = (spell_numbers(line) for line in chosen)
    # A number at the start becomes a lower-case word, so restore the capital.
    return [line[0].upper() + line[1:] for line in spelled]


def main(argv: list[str] | None = None) -> int:
    """Read the app's lines and write the recording script.

    Args:
        argv: Command-line arguments, without the program name.

    Returns:
        The process exit code.
    """
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("lines", type=Path)
    parser.add_argument("output", type=Path, nargs="?", default=DEFAULT_OUT)
    parser.add_argument("--count", type=int, default=DEFAULT_COUNT)
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    script = build(args.lines.read_text(encoding="utf-8").splitlines(), args.count)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("\n".join(script) + "\n", encoding="utf-8")
    LOG.info("Wrote %d sentences to %s", len(script), args.output)
    return 0


if __name__ == "__main__":
    sys.exit(main())
