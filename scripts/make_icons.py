"""Draw the Monkey Math icons from the same monkey and banana the app uses.

Usage:
    python scripts/make_icons.py

Writes the app icon, the Android adaptive-icon foreground, the splash image,
the favicon, and the Amazon Appstore icons (512 and 114 pixels). The shapes
match ``app/src/ui/art.tsx``. Rendering uses ImageMagick (``magick``).
"""

from __future__ import annotations

import logging
import shutil

# magick is run with fixed arguments and file paths this script builds.
import subprocess  # nosec B404
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

LOG = logging.getLogger("make_icons")
ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "app" / "assets"
STORE = ROOT / "docs" / "store"

GREEN = "#2E9E4F"
FUR = "#8B5A2B"
BELLY = "#F3D9B1"
INK = "#3B2A1A"
BANANA = "#FFD93B"
BANANA_DARK = "#C9A01A"

BANANA_PATH = "M6 28 C 8 10, 26 4, 36 8 C 28 10, 16 16, 14 30 C 12 34, 7 33, 6 28 Z"


class IconError(RuntimeError):
    """Raised when the icons cannot be drawn."""


def monkey() -> str:
    """The happy monkey face from art.tsx, in a 100 x 100 box."""
    return (
        f'<circle cx="14" cy="50" r="12" fill="{FUR}"/>'
        f'<circle cx="14" cy="50" r="6" fill="{BELLY}"/>'
        f'<circle cx="86" cy="50" r="12" fill="{FUR}"/>'
        f'<circle cx="86" cy="50" r="6" fill="{BELLY}"/>'
        f'<circle cx="50" cy="50" r="36" fill="{FUR}"/>'
        f'<ellipse cx="50" cy="60" rx="26" ry="22" fill="{BELLY}"/>'
        f'<circle cx="38" cy="46" r="5" fill="{INK}"/>'
        f'<circle cx="62" cy="46" r="5" fill="{INK}"/>'
        '<circle cx="39.5" cy="44.5" r="1.8" fill="#fff"/>'
        '<circle cx="63.5" cy="44.5" r="1.8" fill="#fff"/>'
        f'<circle cx="46" cy="59" r="1.8" fill="{INK}"/>'
        f'<circle cx="54" cy="59" r="1.8" fill="{INK}"/>'
        f'<path d="M37 67 Q50 80 63 67" fill="none" stroke="{INK}" '
        'stroke-width="2.5" stroke-linecap="round"/>'
    )


def banana() -> str:
    """The banana from art.tsx, in a 44 x 44 box."""
    return (
        f'<path d="{BANANA_PATH}" fill="{BANANA}" stroke="{BANANA_DARK}" '
        'stroke-width="2" stroke-linejoin="round"/>'
        f'<path d="M34 6 L38 4" stroke="{FUR}" stroke-width="3" '
        'stroke-linecap="round"/>'
    )


@dataclass(frozen=True)
class Layout:
    """Where the monkey and banana sit in a 100 x 100 icon."""

    background: bool
    monkey_scale: float
    monkey_x: float
    monkey_y: float


# Full icon: green square, monkey filling most of it.
FULL = Layout(background=True, monkey_scale=0.8, monkey_x=10, monkey_y=6)
# Adaptive foreground: Android may crop to a circle, so keep inside the middle 66%.
ADAPTIVE = Layout(background=False, monkey_scale=0.55, monkey_x=22.5, monkey_y=20)
# Splash: on the cream splash colour, no background.
SPLASH = Layout(background=False, monkey_scale=0.8, monkey_x=10, monkey_y=6)


def icon_svg(layout: Layout) -> str:
    """Compose the icon as SVG text.

    Args:
        layout: Placement of the pictures.

    Returns:
        A complete SVG document.
    """
    s = layout.monkey_scale
    # The banana sits in the monkey's lower right, scaled with it.
    banana_x = layout.monkey_x + 60 * s
    banana_y = layout.monkey_y + 66 * s
    parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
        f'<rect width="100" height="100" fill="{GREEN}"/>' if layout.background else "",
        f'<g transform="translate({layout.monkey_x} {layout.monkey_y}) scale({s})">',
        monkey(),
        "</g>",
        f'<g transform="translate({banana_x:g} {banana_y:g}) scale({0.85 * s:g})">',
        banana(),
        "</g>",
        "</svg>",
    ]
    return "".join(parts)


# (layout, size in pixels, output path)
OUTPUTS: list[tuple[Layout, int, Path]] = [
    (FULL, 1024, ASSETS / "icon.png"),
    (ADAPTIVE, 1024, ASSETS / "android-icon-foreground.png"),
    (SPLASH, 1024, ASSETS / "splash-icon.png"),
    (FULL, 48, ASSETS / "favicon.png"),
    (FULL, 512, STORE / "icon-512.png"),
    (FULL, 114, STORE / "icon-114.png"),
]


def render(svg: str, size: int, out: Path, workdir: Path) -> None:
    """Render SVG text to a square PNG.

    Args:
        svg: The SVG document.
        size: Width and height in pixels.
        out: Destination PNG.
        workdir: Folder for the temporary SVG file.

    Raises:
        IconError: If ImageMagick is missing or fails.
    """
    magick = shutil.which("magick")
    if magick is None:
        raise IconError("ImageMagick (magick) is not installed.")
    source = workdir / f"{out.stem}-{size}.svg"
    source.write_text(svg, encoding="utf-8")
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        magick, "-background", "none", "-density", "1200", str(source),
        "-resize", f"{size}x{size}", "-depth", "8", f"PNG32:{out}",
    ]  # fmt: skip
    result = subprocess.run(  # nosec B603
        cmd, capture_output=True, text=True, check=False
    )
    if result.returncode != 0:
        raise IconError(f"magick failed for {out.name}: {result.stderr.strip()}")


def main(argv: list[str] | None = None) -> int:
    """Draw every icon.

    Args:
        argv: Unused, accepted for a uniform script interface.

    Returns:
        Process exit code.
    """
    del argv
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    try:
        with tempfile.TemporaryDirectory() as workdir:
            for layout, size, out in OUTPUTS:
                render(icon_svg(layout), size, out, Path(workdir))
                LOG.info("Wrote %s (%dx%d)", out.relative_to(ROOT), size, size)
    except IconError as err:
        LOG.error("Icons not drawn: %s", err)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
