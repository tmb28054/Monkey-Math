"""Thin wrapper around the microphone and speaker for the voice recorder.

Kept small on purpose: the tests replace it with a fake, and everything that
can be checked without a microphone lives in record_voice.py.
Needs ``pip install -e ".[voice]"`` (sounddevice).
"""

from __future__ import annotations

from collections.abc import Callable

SAMPLE_RATE = 22050


def record(wait_for_stop: Callable[[], object]) -> bytes:
    """Record from the default microphone until ``wait_for_stop`` returns.

    Args:
        wait_for_stop: Blocks while recording, for example ``input``.

    Returns:
        Mono 16-bit PCM audio at SAMPLE_RATE.
    """
    # Imported here so the module loads (and its tests run) without PortAudio.
    import sounddevice  # pylint: disable=import-outside-toplevel

    chunks: list[bytes] = []

    def keep(data: object, _frames: int, _time: object, _status: object) -> None:
        chunks.append(bytes(data))  # type: ignore[call-overload]

    with sounddevice.RawInputStream(
        samplerate=SAMPLE_RATE, channels=1, dtype="int16", callback=keep
    ):
        wait_for_stop()
    return b"".join(chunks)


def play(audio: bytes) -> None:
    """Play mono 16-bit PCM audio and wait until it ends.

    Args:
        audio: Audio as returned by ``record``.
    """
    import sounddevice  # pylint: disable=import-outside-toplevel

    with sounddevice.RawOutputStream(
        samplerate=SAMPLE_RATE, channels=1, dtype="int16"
    ) as stream:
        stream.write(audio)
