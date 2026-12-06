"""Tests for scripts/make_icons.py."""

from __future__ import annotations

import runpy
import shutil
import sys
from pathlib import Path
from subprocess import CompletedProcess
from typing import Any

import pytest

import make_icons

# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring


@pytest.mark.smoke
def test_smoke_full_icon_has_background_monkey_and_banana() -> None:
    svg = make_icons.icon_svg(make_icons.FULL)
    assert svg.startswith('<svg xmlns="http://www.w3.org/2000/svg"')
    assert f'fill="{make_icons.GREEN}"' in svg
    assert make_icons.BANANA_PATH in svg
    assert 'r="36"' in svg


def test_transparent_icons_have_no_background() -> None:
    for layout in (make_icons.ADAPTIVE, make_icons.SPLASH):
        assert make_icons.GREEN not in make_icons.icon_svg(layout)


def test_adaptive_monkey_stays_inside_the_safe_zone() -> None:
    # Android may crop to a circle; keep the drawing within the middle 66%.
    layout = make_icons.ADAPTIVE
    left = layout.monkey_x
    right = layout.monkey_x + 100 * layout.monkey_scale
    assert left >= 17 and right <= 83


def test_outputs_cover_app_and_store() -> None:
    names = {(out.name, size) for _, size, out in make_icons.OUTPUTS}
    assert ("icon.png", 1024) in names
    assert ("icon-512.png", 512) in names
    assert ("icon-114.png", 114) in names


def test_render_calls_magick(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[list[str]] = []

    def fake(cmd: list[str], **_k: Any) -> CompletedProcess[str]:
        calls.append(cmd)
        return CompletedProcess(cmd, 0, "", "")

    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: "/bin/magick")
    monkeypatch.setattr(make_icons.subprocess, "run", fake)
    out = tmp_path / "sub" / "i.png"
    make_icons.render("<svg/>", 64, out, tmp_path)
    assert calls[0][0] == "/bin/magick"
    assert "64x64!" in calls[0]
    assert calls[0][-1] == f"PNG32:{out}"
    assert (tmp_path / "i-64.svg").read_text(encoding="utf-8") == "<svg/>"
    assert out.parent.is_dir()


def test_render_reports_problems(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: None)
    with pytest.raises(make_icons.IconError, match="not installed"):
        make_icons.render("<svg/>", 8, tmp_path / "a.png", tmp_path)
    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: "/bin/magick")
    monkeypatch.setattr(
        make_icons.subprocess,
        "run",
        lambda cmd, **_k: CompletedProcess(cmd, 1, "", "bad svg"),
    )
    with pytest.raises(make_icons.IconError, match="bad svg"):
        make_icons.render("<svg/>", 8, tmp_path / "a.png", tmp_path)


def test_main_writes_every_icon(monkeypatch: pytest.MonkeyPatch) -> None:
    written: list[tuple[int, int | None, Path]] = []
    annotated: list[Path] = []
    outputs = [(make_icons.FULL, 16, make_icons.ROOT / "trash" / "t.png")]
    monkeypatch.setattr(make_icons, "OUTPUTS", outputs)

    def fake_render(  # pylint: disable=too-many-arguments,too-many-positional-arguments
        _svg: str,
        size: int,
        out: Path,
        _w: Path,
        height: int | None = None,
        _density: int = 1200,
    ) -> None:
        written.append((size, height, out))

    monkeypatch.setattr(make_icons, "render", fake_render)
    monkeypatch.setattr(make_icons, "annotate", annotated.append)
    assert make_icons.main([]) == 0
    assert written == [
        (16, None, outputs[0][2]),
        (1024, 500, make_icons.FEATURE_OUT),
    ]
    assert annotated == [make_icons.FEATURE_OUT]


def test_feature_graphic_picture() -> None:
    svg = make_icons.feature_svg()
    assert 'viewBox="0 0 1024 500"' in svg
    assert make_icons.BANANA_PATH in svg
    assert "<text" not in svg


def test_annotate_writes_every_line(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    font = tmp_path / "font.ttf"
    font.write_bytes(b"")
    calls: list[list[str]] = []

    def fake(cmd: list[str], **_k: Any) -> CompletedProcess[str]:
        calls.append(cmd)
        return CompletedProcess(cmd, 0, "", "")

    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: "/bin/magick")
    monkeypatch.setattr(make_icons.subprocess, "run", fake)
    image = tmp_path / "f.png"
    make_icons.annotate(image, font)
    cmd = calls[0]
    assert cmd[1:4] == [str(image), "-font", str(font)]
    for text, *_rest in make_icons.FEATURE_TEXT:
        assert text in cmd
    assert cmd[-1] == f"PNG32:{image}"


def test_annotate_reports_problems(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    image = tmp_path / "f.png"
    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: None)
    with pytest.raises(make_icons.IconError, match="not installed"):
        make_icons.annotate(image, tmp_path / "font.ttf")
    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: "/bin/magick")
    with pytest.raises(make_icons.IconError, match="Font not found"):
        make_icons.annotate(image, tmp_path / "missing.ttf")
    font = tmp_path / "font.ttf"
    font.write_bytes(b"")
    monkeypatch.setattr(
        make_icons.subprocess,
        "run",
        lambda cmd, **_k: CompletedProcess(cmd, 1, "", "no font"),
    )
    with pytest.raises(make_icons.IconError, match="no font"):
        make_icons.annotate(image, font)


def test_render_can_make_a_wide_image(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    calls: list[list[str]] = []
    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: "/bin/magick")
    monkeypatch.setattr(
        make_icons.subprocess,
        "run",
        lambda cmd, **_k: calls.append(cmd) or CompletedProcess(cmd, 0, "", ""),
    )
    make_icons.render("<svg/>", 1024, tmp_path / "w.png", tmp_path, 500, 144)
    assert "1024x500!" in calls[0]
    assert calls[0][calls[0].index("-density") + 1] == "144"


def test_main_fails_cleanly(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(make_icons.shutil, "which", lambda _n: None)
    assert make_icons.main() == 1


def test_runs_as_a_script(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("PATH", "")
    monkeypatch.setattr(sys, "argv", ["make_icons.py"])
    with pytest.raises(SystemExit) as exit_info:
        runpy.run_path(make_icons.__file__, run_name="__main__")
    assert exit_info.value.code == 1


@pytest.mark.skipif(
    shutil.which("magick") is None or not make_icons.FEATURE_FONT.exists(),
    reason="needs ImageMagick and the macOS font",
)
def test_real_feature_graphic(tmp_path: Path) -> None:
    out = tmp_path / "feature.png"
    make_icons.render(make_icons.feature_svg(), 1024, out, tmp_path, 500, 144)
    make_icons.annotate(out)
    data = out.read_bytes()
    assert int.from_bytes(data[16:20], "big") == 1024
    assert int.from_bytes(data[20:24], "big") == 500


@pytest.mark.skipif(shutil.which("magick") is None, reason="needs ImageMagick")
def test_real_render_makes_a_square_png(tmp_path: Path) -> None:
    out = tmp_path / "icon.png"
    make_icons.render(make_icons.icon_svg(make_icons.FULL), 32, out, tmp_path)
    data = out.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    width = int.from_bytes(data[16:20], "big")
    height = int.from_bytes(data[20:24], "big")
    assert (width, height) == (32, 32)
