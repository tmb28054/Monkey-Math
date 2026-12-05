"""Build a sideloadable Monkey Math APK for Fire tablets.

Usage:
    python scripts/build_apk.py [--install]

Needs a JDK (17 or newer) and the Android SDK (``ANDROID_HOME``). The APK lands
in ``dist/monkey-math.apk``. With ``--install`` it is also pushed to a tablet
connected over USB or Wi-Fi debugging using ``adb``.
"""

from __future__ import annotations

import argparse
import logging
import os
import shutil
# The build only runs fixed tool names with fixed arguments, never user input.
import subprocess  # nosec B404
import sys
from collections.abc import Sequence
from pathlib import Path

LOG = logging.getLogger("build_apk")
ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
DIST = ROOT / "dist"
APK_OUT = DIST / "monkey-math.apk"


class BuildError(RuntimeError):
    """Raised when the build cannot continue."""


def toolchain_problems(env: dict[str, str] | None = None) -> list[str]:
    """List what is missing before a build can start.

    Args:
        env: Environment variables, defaults to ``os.environ``.

    Returns:
        Human-readable problems. Empty when the toolchain looks complete.
    """
    env = dict(os.environ) if env is None else env
    problems: list[str] = []
    if shutil.which("java") is None:
        problems.append("Java (JDK 17 or newer) is not installed or not on PATH.")
    sdk = env.get("ANDROID_HOME") or env.get("ANDROID_SDK_ROOT")
    if not sdk:
        problems.append("ANDROID_HOME is not set (install the Android SDK).")
    elif not Path(sdk).is_dir():
        problems.append(f"ANDROID_HOME points to a missing folder: {sdk}")
    for tool in ("node", "npm", "npx"):
        if shutil.which(tool) is None:
            problems.append(f"{tool} is not installed or not on PATH.")
    return problems


def run(cmd: Sequence[str], cwd: Path) -> None:
    """Run a command, stopping the build if it fails.

    Args:
        cmd: Command and arguments.
        cwd: Working directory.

    Raises:
        BuildError: If the command exits with an error.
    """
    LOG.info("$ %s", " ".join(cmd))
    # No stdin: a tool waiting for input would stop a background build.
    result = subprocess.run(  # nosec B603
        cmd, cwd=cwd, check=False, stdin=subprocess.DEVNULL
    )
    if result.returncode != 0:
        raise BuildError(f"command failed ({result.returncode}): {' '.join(cmd)}")


def find_apk(android_dir: Path) -> Path:
    """Locate the release APK Gradle produced.

    Args:
        android_dir: The generated ``android`` project folder.

    Returns:
        Path to the APK.

    Raises:
        BuildError: If no APK was produced.
    """
    found = sorted(android_dir.glob("app/build/outputs/apk/release/*.apk"))
    if not found:
        raise BuildError("Gradle finished but no release APK was found")
    return found[0]


def build() -> Path:
    """Run the full build.

    Returns:
        Path to ``dist/monkey-math.apk``.

    Raises:
        BuildError: If the toolchain is incomplete or a step fails.
    """
    problems = toolchain_problems()
    if problems:
        raise BuildError("Cannot build yet:\n- " + "\n- ".join(problems))
    run(["npm", "ci"], APP)
    run(["npx", "expo", "prebuild", "--platform", "android", "--no-install"], APP)
    android_dir = APP / "android"
    run(["./gradlew", "assembleRelease"], android_dir)
    DIST.mkdir(exist_ok=True)
    shutil.copyfile(find_apk(android_dir), APK_OUT)
    LOG.info("Built %s", APK_OUT)
    return APK_OUT


def install(apk: Path) -> None:
    """Install the APK on a connected device.

    Args:
        apk: APK path.

    Raises:
        BuildError: If adb is missing or the install fails.
    """
    if shutil.which("adb") is None:
        raise BuildError("adb is not installed, so the APK cannot be pushed.")
    run(["adb", "install", "-r", str(apk)], ROOT)


def main(argv: list[str] | None = None) -> int:
    """Entry point.

    Args:
        argv: Arguments, defaults to ``sys.argv``.

    Returns:
        Process exit code.
    """
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    parser = argparse.ArgumentParser(description="Build the Monkey Math APK.")
    parser.add_argument(
        "--install", action="store_true", help="adb install after build"
    )
    args = parser.parse_args(sys.argv[1:] if argv is None else argv)
    try:
        apk = build()
        if args.install:
            install(apk)
    except BuildError as err:
        LOG.error("%s", err)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
