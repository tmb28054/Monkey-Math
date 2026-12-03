"""CloudWatch Embedded Metric Format (EMF) helpers.

Metrics use only the Nickname dimension to keep custom-metric cost small.
Per-level and most-missed views come from Logs Insights over the answer log
lines written by :func:`emit_answer_log`.
"""

from __future__ import annotations

import json
import logging
import re
import sys
import unicodedata
from dataclasses import dataclass
from typing import Any

NAMESPACE = "MonkeyMath"


class _StdoutHandler(logging.StreamHandler):  # type: ignore[type-arg]
    """Stream handler that looks up ``sys.stdout`` on every write."""

    def __init__(self) -> None:
        super().__init__()

    @property
    def stream(self) -> Any:  # type: ignore[override]
        """The current ``sys.stdout``."""
        return sys.stdout

    @stream.setter
    def stream(self, _value: Any) -> None:
        """Ignore assignment from the base class constructor."""


def _build_logger() -> logging.Logger:
    """Return a logger that writes bare messages to stdout.

    EMF needs each log line to be exactly one JSON document, so the usual
    level/time prefix is left out.
    """
    logger = logging.getLogger("monkeymath.emf")
    if not logger.handlers:
        handler = _StdoutHandler()
        handler.setFormatter(logging.Formatter("%(message)s"))
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)
        logger.propagate = False
    return logger


_LOG = _build_logger()


@dataclass(frozen=True)
class Metric:
    """One metric value in an EMF record."""

    name: str
    unit: str
    value: float


def safe_nickname(nickname: str) -> str:
    """Make a nickname safe as a CloudWatch dimension value.

    Dimension values must be ASCII, so accents are folded and other characters
    are dropped.

    Args:
        nickname: The nickname as typed on the tablet.

    Returns:
        An ASCII nickname, or ``"kid"`` when nothing is left.
    """
    folded = (
        unicodedata.normalize("NFKD", nickname.strip())
        .encode("ascii", "ignore")
        .decode("ascii")
    )
    cleaned = re.sub(r"[^A-Za-z0-9 _.-]", "", folded).strip()
    return cleaned or "kid"


def _record(nick: str, ts_ms: int, metrics: list[Metric]) -> None:
    record: dict[str, Any] = {
        "_aws": {
            "Timestamp": ts_ms,
            "CloudWatchMetrics": [
                {
                    "Namespace": NAMESPACE,
                    "Dimensions": [["Nickname"]],
                    "Metrics": [{"Name": m.name, "Unit": m.unit} for m in metrics],
                }
            ],
        },
        "Nickname": nick,
    }
    for metric in metrics:
        record[metric.name] = metric.value
    _LOG.info(json.dumps(record, separators=(",", ":")))


def metrics_for(event: dict[str, Any]) -> list[Metric]:
    """List the metrics an accepted event produces.

    Args:
        event: A validated event.

    Returns:
        Metrics for the event, empty when the type has none.
    """
    etype = event["type"]
    if etype == "session_end":
        return [
            Metric("SessionSeconds", "Seconds", event["activeSeconds"]),
            Metric("Sessions", "Count", 1),
        ]
    if etype == "answer":
        return [
            Metric("Answers", "Count", 1),
            # The average of Correct (0 or 1) is the success rate.
            Metric("Correct", "None", 1 if event["correct"] else 0),
            Metric("AnswerMillis", "Milliseconds", event["ms"]),
            Metric("LevelReached", "None", event["level"]),
        ]
    if etype == "level_complete":
        return [Metric("LevelsCompleted", "Count", 1)]
    return []


def emit_metrics(nick: str, event: dict[str, Any]) -> None:
    """Write one EMF line for an accepted event.

    Args:
        nick: Sanitised nickname used as the dimension value.
        event: A validated event.
    """
    metrics = metrics_for(event)
    if metrics:
        _record(nick, event["ts"], metrics)


def emit_answer_log(nick: str, event: dict[str, Any]) -> None:
    """Write the structured answer line queried by Logs Insights.

    Args:
        nick: Sanitised nickname.
        event: A validated ``answer`` event.
    """
    line = {
        "log": "answer",
        "nickname": nick,
        "level": event["level"],
        "key": event["key"],
        "correct": 1 if event["correct"] else 0,
        "ms": event["ms"],
        "ts": event["ts"],
    }
    _LOG.info(json.dumps(line, separators=(",", ":")))
