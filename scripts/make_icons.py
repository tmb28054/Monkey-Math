"""Draw the Monkey Knows Math icons from the same monkey and banana the app uses.

Usage:
    python scripts/make_icons.py

Writes the app icon, the Android adaptive-icon foreground, the splash image,
the favicon, the store icons (512 and 114 pixels) and the Google Play feature
graphic (1024 x 500). The shapes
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


FEATURE_WIDTH = 1024
FEATURE_HEIGHT = 500
FEATURE_OUT = STORE / "feature-graphic.png"
# The feature canvas is already 1024 units wide, so 2x the default 72 dpi is plenty.
FEATURE_DENSITY = 144
FEATURE_FONT = Path("/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf")
# (text, point size, colour, x, y) for the feature graphic's words.
FEATURE_TEXT: list[tuple[str, int, str, int, int]] = [
    ("Monkey Knows", 76, BANANA, 420, 175),
    ("Math", 76, BANANA, 420, 255),
    ("Math practice with monkeys", 34, "#FFFFFF", 424, 325),
    ("and bananas", 34, "#FFFFFF", 424, 370),
]


def feature_svg() -> str:
    """The picture part of the Google Play feature graphic (1024 x 500).

    The words are added afterwards by :func:`annotate`, because ImageMagick's SVG
    renderer cannot find fonts by name.

    Returns:
        A complete SVG document.
    """
    return "".join(
        [
            '<svg xmlns="http://www.w3.org/2000/svg" '
            f'viewBox="0 0 {FEATURE_WIDTH} {FEATURE_HEIGHT}">',
            f'<rect width="{FEATURE_WIDTH}" height="{FEATURE_HEIGHT}" fill="{GREEN}"/>',
            '<g transform="translate(50 90) scale(3.2)">',
            monkey(),
            "</g>",
            '<g transform="translate(250 290) scale(2.8)">',
            banana(),
            "</g>",
            "</svg>",
        ]
    )


def annotate(image: Path, font: Path = FEATURE_FONT) -> None:
    """Write the feature graphic's words onto an image.

    Args:
        image: PNG to draw on, changed in place.
        font: TrueType font file.

    Raises:
        IconError: If the font or ImageMagick is missing, or drawing fails.
    """
    magick = shutil.which("magick")
    if magick is None:
        raise IconError("ImageMagick (magick) is not installed.")
    if not font.exists():
        raise IconError(f"Font not found: {font}")
    cmd = [magick, str(image), "-font", str(font)]
    for text, points, colour, x, y in FEATURE_TEXT:
        cmd += ["-pointsize", str(points), "-fill", colour]
        cmd += ["-annotate", f"+{x}+{y}", text]
    cmd.append(f"PNG32:{image}")
    result = subprocess.run(  # nosec B603
        cmd, capture_output=True, text=True, check=False
    )
    if result.returncode != 0:
        raise IconError(f"magick could not add text: {result.stderr.strip()}")


# (layout, size in pixels, output path)
OUTPUTS: list[tuple[Layout, int, Path]] = [
    (FULL, 1024, ASSETS / "icon.png"),
    (ADAPTIVE, 1024, ASSETS / "android-icon-foreground.png"),
    (SPLASH, 1024, ASSETS / "splash-icon.png"),
    (FULL, 48, ASSETS / "favicon.png"),
    (FULL, 512, STORE / "icon-512.png"),
    (FULL, 114, STORE / "icon-114.png"),
]


def render(  # pylint: disable=too-many-arguments,too-many-positional-arguments
    svg: str,
    size: int,
    out: Path,
    workdir: Path,
    height: int | None = None,
    density: int = 1200,
) -> None:
    """Render SVG text to a PNG.

    Args:
        svg: The SVG document.
        size: Width in pixels (and height, unless ``height`` is given).
        out: Destination PNG.
        workdir: Folder for the temporary SVG file.
        height: Height in pixels for non-square images.
        density: Rasterising resolution. The icons draw on a 100-unit canvas and
            need a high value; wide images on a 1024-unit canvas need far less.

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
        magick, "-background", "none", "-density", str(density), str(source),
        "-resize", f"{size}x{height or size}!", "-depth", "8", f"PNG32:{out}",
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
            render(
                feature_svg(),
                FEATURE_WIDTH,
                FEATURE_OUT,
                Path(workdir),
                FEATURE_HEIGHT,
                FEATURE_DENSITY,
            )
            annotate(FEATURE_OUT)
            LOG.info("Wrote %s", FEATURE_OUT.relative_to(ROOT))
    except IconError as err:
        LOG.error("Icons not drawn: %s", err)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
