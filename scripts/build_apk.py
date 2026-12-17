"""Build Oban Learns Math for Fire tablets.

Usage:
    python scripts/build_apk.py [--install]   # debug-signed APK for sideloading
    python scripts/build_apk.py --release     # signed APK and AAB for the Appstore

Needs a JDK (17 or newer) and the Android SDK (``ANDROID_HOME``).

The default build is signed with the shared Android debug key, so it updates
the copy already sideloaded on the family tablets. It lands in
``dist/oban-learns-math.apk``. With ``--install`` it is also pushed to a tablet
connected over USB or Wi-Fi debugging using ``adb``.

``--release`` signs with the upload key made by ``scripts/release_key.py`` and
writes ``dist/oban-learns-math-release.apk`` and
``dist/oban-learns-math-release.aab``.
Its version code is the number of commits on the current branch, so every
release build from a newer commit gets a higher number, as the Appstore needs.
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

import fetch_voice
import release_key

LOG = logging.getLogger("build_apk")
ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
DIST = ROOT / "dist"
APK_OUT = DIST / "oban-learns-math.apk"
RELEASE_APK = DIST / "oban-learns-math-release.apk"
RELEASE_AAB = DIST / "oban-learns-math-release.aab"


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


def run(cmd: Sequence[str], cwd: Path, env: dict[str, str] | None = None) -> None:
    """Run a command, stopping the build if it fails.

    Args:
        cmd: Command and arguments.
        cwd: Working directory.
        env: Extra environment variables for the command.

    Raises:
        BuildError: If the command exits with an error.
    """
    LOG.info("$ %s", " ".join(cmd))
    full_env = {**os.environ, **(env or {})}
    # No stdin: a tool waiting for input would stop a background build.
    result = subprocess.run(  # nosec B603
        cmd, cwd=cwd, check=False, stdin=subprocess.DEVNULL, env=full_env
    )
    if result.returncode != 0:
        raise BuildError(f"command failed ({result.returncode}): {' '.join(cmd)}")


def find_output(android_dir: Path, pattern: str) -> Path:
    """Locate a file Gradle produced.

    Args:
        android_dir: The generated ``android`` project folder.
        pattern: Glob below ``app/build/outputs``.

    Returns:
        Path to the file.

    Raises:
        BuildError: If nothing matches.
    """
    found = sorted(android_dir.glob(f"app/build/outputs/{pattern}"))
    if not found:
        raise BuildError(f"Gradle finished but no {pattern} was found")
    return found[0]


def version_code() -> int:
    """Number of commits on the current branch, used as the Android versionCode.

    Returns:
        The commit count.

    Raises:
        BuildError: If git cannot count the commits.
    """
    result = subprocess.run(  # nosec B603 B607
        ["git", "rev-list", "--count", "HEAD"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0 or not result.stdout.strip().isdigit():
        raise BuildError("Cannot read the commit count for the version code.")
    return int(result.stdout.strip())


def signing_env(signing: release_key.Signing, code: int) -> dict[str, str]:
    """Environment variables read by app/plugins/withReleaseSigning.js.

    Args:
        signing: The upload key settings.
        code: Android versionCode.

    Returns:
        Variables to pass to the build commands.
    """
    return {
        "MONKEYMATH_STORE_FILE": str(signing.keystore),
        "MONKEYMATH_STORE_PASSWORD": signing.password,
        "MONKEYMATH_KEY_ALIAS": signing.alias,
        "MONKEYMATH_KEY_PASSWORD": signing.password,
        "MONKEYMATH_VERSION_CODE": str(code),
    }


def build(release: bool = False) -> list[Path]:
    """Run the full build.

    Args:
        release: Sign with the upload key and also build an AAB.

    Returns:
        The files written to ``dist/``.

    Raises:
        BuildError: If the toolchain or upload key is missing, or a step fails.
    """
    problems = toolchain_problems()
    if problems:
        raise BuildError("Cannot build yet:\n- " + "\n- ".join(problems))
    env: dict[str, str] = {}
    if release:
        try:
            env = signing_env(release_key.load(), version_code())
        except release_key.SigningError as err:
            raise BuildError(str(err)) from err
    run(["npm", "ci"], APP)
    try:
        # The Kokoro voice and its engine are too big for git; fetched and cached.
        fetch_voice.install()
    except fetch_voice.FetchError as err:
        raise BuildError(str(err)) from err
    prebuild = ["npx", "expo", "prebuild", "--platform", "android", "--clean"]
    run([*prebuild, "--no-install"], APP, env)
    android_dir = APP / "android"
    tasks = ["assembleRelease", "bundleRelease"] if release else ["assembleRelease"]
    run(["./gradlew", *tasks], android_dir, env)
    DIST.mkdir(exist_ok=True)
    outputs = [(find_output(android_dir, "apk/release/*.apk"), APK_OUT)]
    if release:
        outputs = [
            (outputs[0][0], RELEASE_APK),
            (find_output(android_dir, "bundle/release/*.aab"), RELEASE_AAB),
        ]
    for source, target in outputs:
        shutil.copyfile(source, target)
        LOG.info("Built %s", target)
    return [target for _, target in outputs]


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
    parser = argparse.ArgumentParser(description="Build Oban Learns Math for Android.")
    parser.add_argument(
        "--install", action="store_true", help="adb install the APK after building"
    )
    parser.add_argument(
        "--release",
        action="store_true",
        help="sign with the upload key and also build an AAB for the Appstore",
    )
    args = parser.parse_args(sys.argv[1:] if argv is None else argv)
    try:
        files = build(release=args.release)
        if args.install:
            install(files[0])
    except BuildError as err:
        LOG.error("%s", err)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
