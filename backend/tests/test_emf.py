"""Tests for the EMF helpers and the metrics emitted by the Lambda."""
# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring

from __future__ import annotations

import json
import time
from collections.abc import Callable
from typing import Any

import pytest

import emf
import handler

MakeEvent = Callable[..., dict[str, Any]]
MakeApi = Callable[..., dict[str, Any]]


def _lines(capsys: pytest.CaptureFixture[str]) -> list[dict[str, Any]]:
    out = capsys.readouterr().out
    return [json.loads(line) for line in out.splitlines() if line.strip()]


@pytest.mark.smoke
def test_smoke_answer_metrics(capsys: pytest.CaptureFixture[str]) -> None:
    """An answer produces one EMF line and one structured log line."""
    event = {"type": "answer", "ts": 1000, "level": 3, "key": "add:1+2"}
    event.update(correct=False, ms=900)
    emf.emit_metrics("Bobo", event)
    emf.emit_answer_log("Bobo", event)
    metrics, log = _lines(capsys)
    assert metrics["_aws"]["CloudWatchMetrics"][0]["Namespace"] == "MonkeyMath"
    assert metrics["_aws"]["CloudWatchMetrics"][0]["Dimensions"] == [["Nickname"]]
    assert metrics["_aws"]["Timestamp"] == 1000
    assert metrics["Nickname"] == "Bobo"
    assert (metrics["Answers"], metrics["Correct"]) == (1, 0)
    assert metrics["AnswerMillis"] == 900
    assert metrics["LevelReached"] == 3
    assert log == {
        "log": "answer",
        "nickname": "Bobo",
        "level": 3,
        "key": "add:1+2",
        "correct": 0,
        "ms": 900,
        "ts": 1000,
    }


def test_every_declared_metric_has_a_value(
    capsys: pytest.CaptureFixture[str],
) -> None:
    emf.emit_metrics("A", {"type": "session_end", "ts": 5, "activeSeconds": 60})
    (line,) = _lines(capsys)
    declared = line["_aws"]["CloudWatchMetrics"][0]["Metrics"]
    assert {m["Name"] for m in declared} == {"SessionSeconds", "Sessions"}
    assert all(m["Name"] in line for m in declared)
    assert line["SessionSeconds"] == 60


def test_level_complete_metric(capsys: pytest.CaptureFixture[str]) -> None:
    emf.emit_metrics("A", {"type": "level_complete", "ts": 5, "level": 2})
    (line,) = _lines(capsys)
    assert line["LevelsCompleted"] == 1


def test_session_start_has_no_metrics(capsys: pytest.CaptureFixture[str]) -> None:
    emf.emit_metrics("A", {"type": "session_start", "ts": 5})
    assert _lines(capsys) == []


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("Bobo", "Bobo"),
        ("  Zoë  ", "Zoe"),
        ("José-Luis", "Jose-Luis"),
        ("😀", "kid"),
        ("a/b*c", "abc"),
    ],
)
def test_safe_nickname(raw: str, expected: str) -> None:
    assert emf.safe_nickname(raw) == expected


def test_lambda_emits_metrics_only_for_new_events(
    table: Any,
    make_event: MakeEvent,
    api_event: MakeApi,
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert table is not None
    event = make_event()
    handler.lambda_handler(api_event([event], nickname="Zoë"), None)
    first = _lines(capsys)
    handler.lambda_handler(api_event([event], nickname="Zoë"), None)
    second = _lines(capsys)
    assert len(first) == 2
    assert first[0]["Nickname"] == "Zoe"
    assert second == []


def test_metric_timestamp_is_event_time(
    table: Any,
    make_event: MakeEvent,
    api_event: MakeApi,
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert table is not None
    ts = int(time.time() * 1000) - 3 * 86_400_000
    handler.lambda_handler(api_event([make_event(ts=ts)]), None)
    assert _lines(capsys)[0]["_aws"]["Timestamp"] == ts
