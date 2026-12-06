"""Create and load the Monkey Knows Math upload (release signing) key.

Usage:
    python scripts/release_key.py create   # once, then back up the folder
    python scripts/release_key.py show     # print where the key is and its fingerprint

The key and its password live outside the repo, in ``~/.monkeymath/``
(override with ``MONKEYMATH_KEY_DIR``). Every Appstore update must be signed
with the same key, so back up that folder somewhere safe. If it is lost, the
app cannot be updated and must be published again as a new app.
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import secrets
import shutil

# keytool is run with fixed arguments; passwords go through the environment.
import subprocess  # nosec B404
import sys
from dataclasses import dataclass
from pathlib import Path

LOG = logging.getLogger("release_key")
ALIAS = "monkeymath"
DNAME = "CN=Topaz Bott, O=Monkey Knows Math"
# About 27 years. Stores ask for keys valid well beyond the app's life.
VALIDITY_DAYS = "10000"


class SigningError(RuntimeError):
    """Raised when the upload key is missing, unreadable or cannot be made."""


@dataclass(frozen=True)
class Signing:
    """Where the upload key is and how to open it."""

    keystore: Path
    alias: str
    password: str


def key_dir() -> Path:
    """Folder holding the key and its settings.

    Returns:
        ``$MONKEYMATH_KEY_DIR`` or ``~/.monkeymath``.
    """
    return Path(os.environ.get("MONKEYMATH_KEY_DIR", Path.home() / ".monkeymath"))


def keytool() -> str:
    """Find keytool, preferring ``$JAVA_HOME/bin``.

    Returns:
        Path to keytool.

    Raises:
        SigningError: If keytool cannot be found.
    """
    java_home = os.environ.get("JAVA_HOME")
    if java_home and (Path(java_home) / "bin" / "keytool").exists():
        return str(Path(java_home) / "bin" / "keytool")
    found = shutil.which("keytool")
    if found is None:
        raise SigningError("keytool was not found. Set JAVA_HOME to a JDK.")
    return found


def load(folder: Path | None = None) -> Signing:
    """Read the upload key settings.

    Args:
        folder: Key folder, defaults to :func:`key_dir`.

    Returns:
        The signing settings.

    Raises:
        SigningError: If the key or its settings are missing or broken.
    """
    folder = folder or key_dir()
    settings = folder / "signing.json"
    if not settings.exists():
        raise SigningError(
            f"No upload key in {folder}. Run: python scripts/release_key.py create"
        )
    try:
        data = json.loads(settings.read_text(encoding="utf-8"))
        signing = Signing(folder / data["keystore"], data["alias"], data["password"])
    except (ValueError, KeyError, TypeError) as err:
        raise SigningError(f"{settings} is damaged: {err}") from err
    if not signing.keystore.exists():
        raise SigningError(f"The keystore {signing.keystore} is missing.")
    return signing


def create(folder: Path | None = None) -> Signing:
    """Make a new upload key. Refuses to replace an existing one.

    Args:
        folder: Key folder, defaults to :func:`key_dir`.

    Returns:
        The new signing settings.

    Raises:
        SigningError: If a key already exists or keytool fails.
    """
    folder = folder or key_dir()
    settings = folder / "signing.json"
    keystore = folder / "monkey-math-upload.jks"
    if settings.exists() or keystore.exists():
        raise SigningError(f"An upload key already exists in {folder}. Not replaced.")
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    password = secrets.token_urlsafe(24)
    cmd = [
        keytool(), "-genkeypair", "-storetype", "PKCS12",
        "-keystore", str(keystore), "-alias", ALIAS,
        "-keyalg", "RSA", "-keysize", "4096", "-validity", VALIDITY_DAYS,
        "-dname", DNAME,
        "-storepass:env", "MONKEYMATH_STORE_PASSWORD",
        "-keypass:env", "MONKEYMATH_STORE_PASSWORD",
    ]  # fmt: skip
    env = {**os.environ, "MONKEYMATH_STORE_PASSWORD": password}
    result = subprocess.run(  # nosec B603
        cmd, env=env, capture_output=True, text=True, check=False
    )
    if result.returncode != 0:
        raise SigningError(f"keytool failed: {result.stderr.strip()}")
    settings.write_text(
        json.dumps({"keystore": keystore.name, "alias": ALIAS, "password": password}),
        encoding="utf-8",
    )
    settings.chmod(0o600)
    keystore.chmod(0o600)
    return Signing(keystore, ALIAS, password)


def fingerprint(signing: Signing) -> str:
    """SHA-256 fingerprint of the upload certificate.

    Args:
        signing: The signing settings.

    Returns:
        The fingerprint as keytool prints it.

    Raises:
        SigningError: If keytool cannot read the keystore.
    """
    cmd = [
        keytool(), "-list", "-v", "-keystore", str(signing.keystore),
        "-alias", signing.alias, "-storepass:env", "MONKEYMATH_STORE_PASSWORD",
    ]  # fmt: skip
    env = {**os.environ, "MONKEYMATH_STORE_PASSWORD": signing.password}
    result = subprocess.run(  # nosec B603
        cmd, env=env, capture_output=True, text=True, check=False
    )
    for line in result.stdout.splitlines():
        if line.strip().startswith("SHA256:"):
            return line.split("SHA256:", 1)[1].strip()
    raise SigningError(f"Cannot read the keystore: {result.stderr.strip()}")


def main(argv: list[str] | None = None) -> int:
    """Entry point.

    Args:
        argv: Arguments, defaults to ``sys.argv``.

    Returns:
        Process exit code.
    """
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    parser = argparse.ArgumentParser(
        description="Manage the Monkey Knows Math upload key."
    )
    parser.add_argument("action", choices=["create", "show"])
    args = parser.parse_args(sys.argv[1:] if argv is None else argv)
    try:
        _report(args.action)
        return 0
    except SigningError as err:
        LOG.error("Upload key problem: %s", err)
        return 1


def _report(action: str) -> None:
    """Create or load the key and print where it is and its fingerprint."""
    signing = create() if action == "create" else load()
    LOG.info("Upload key: %s (alias %s)", signing.keystore, signing.alias)
    LOG.info("SHA-256: %s", fingerprint(signing))
    if action == "create":
        LOG.info("Back up %s now. Updates need this exact key.", key_dir())

if __name__ == "__main__":
    sys.exit(main())
