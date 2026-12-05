"""Tests for the events Lambda."""
# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring

from __future__ import annotations

import base64
import json
import time
from collections.abc import Callable
from typing import Any

import pytest

import handler

MakeEvent = Callable[..., dict[str, Any]]
MakeApi = Callable[..., dict[str, Any]]


def _body(response: dict[str, Any]) -> dict[str, Any]:
    return json.loads(response["body"])


def _item(table: Any, sk: str, pid: str = "p-1") -> dict[str, Any] | None:
    return table.get_item(Key={"PK": f"P#{pid}", "SK": sk}).get("Item")


@pytest.mark.smoke
def test_smoke_accepts_answer(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    """The happy path stores an answer and updates rollups."""
    response = handler.lambda_handler(api_event([make_event()]), None)
    assert response["statusCode"] == 200
    assert _body(response) == {"accepted": 1, "duplicates": 0, "rejected": []}
    assert _item(table, "META")["nickname"] == "Bobo"
    assert _item(table, "L#04")["correctCount"] == 1


def test_duplicate_events_are_not_counted_twice(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    event = make_event()
    handler.lambda_handler(api_event([event]), None)
    response = handler.lambda_handler(api_event([event]), None)
    assert _body(response) == {"accepted": 0, "duplicates": 1, "rejected": []}
    assert _item(table, "L#04")["answers"] == 1


def test_session_end_updates_daily_rollup(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    ts = int(time.time() * 1000) - 5000
    events = [
        make_event("session_start", ts=ts),
        make_event("session_end", ts=ts, activeSeconds=100),
        make_event("session_end", ts=ts, activeSeconds=50),
    ]
    response = handler.lambda_handler(api_event(events), None)
    assert _body(response)["accepted"] == 3
    day = time.strftime("%Y-%m-%d", time.gmtime(ts / 1000))
    rollup = _item(table, f"D#{day}")
    assert rollup["activeSeconds"] == 150
    assert rollup["sessions"] == 2


def test_wrong_answer_counts_answer_but_not_correct(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    events = [make_event(correct=False), make_event(correct=True)]
    handler.lambda_handler(api_event(events), None)
    level = _item(table, "L#04")
    assert level["answers"] == 2
    assert level["correctCount"] == 1


def test_level_complete_marks_progress(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    handler.lambda_handler(api_event([make_event("level_complete")]), None)
    assert _item(table, "L#04")["completed"] is True


@pytest.mark.parametrize(
    ("overrides", "reason"),
    [
        ({"type": "nope"}, "unknown type"),
        ({"ts": 1}, "ts is too old"),
        ({"ts": int(time.time() * 1000) + 10 * 86_400_000}, "ts is in the future"),
        ({"level": 22}, "level must be 1-21"),
        ({"level": 0}, "level must be 1-21"),
        ({"level": True}, "level must be 1-21"),
        ({"correct": "yes"}, "correct must be a boolean"),
        ({"ms": -1}, "ms must be 0-600000"),
        ({"key": ""}, "key must be 1-40 characters"),
        ({"eventId": "bad id!"}, "eventId is invalid"),
        ({"sessionId": ""}, "sessionId is invalid"),
    ],
)
def test_invalid_events_are_rejected(
    table: Any,
    make_event: MakeEvent,
    api_event: MakeApi,
    overrides: dict[str, Any],
    reason: str,
) -> None:
    good = make_event()
    bad = make_event(**overrides)
    response = handler.lambda_handler(api_event([bad, good]), None)
    body = _body(response)
    assert body["accepted"] == 1
    assert body["rejected"][0]["reason"] == reason
    assert _item(table, "L#04")["answers"] == 1


def test_session_end_requires_seconds_in_range(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    bad = make_event("session_end", activeSeconds=90000)
    body = _body(handler.lambda_handler(api_event([bad]), None))
    assert body["rejected"][0]["reason"] == "activeSeconds must be 0-86400"
    assert _item(table, "META") is None


def test_non_object_event_is_rejected(table: Any, api_event: MakeApi) -> None:
    body = _body(handler.lambda_handler(api_event(["x"]), None))
    assert body["rejected"] == [{"eventId": None, "reason": "event must be an object"}]
    assert table.scan()["Count"] == 0


@pytest.mark.parametrize(
    "profile",
    [
        {"id": "bad id", "nickname": "A"},
        {"id": "p-1", "nickname": ""},
        {"id": "p-1", "nickname": "x" * 21},
        {"id": "p-1", "nickname": "A", "avatar": "y" * 40},
        "nope",
    ],
)
def test_invalid_profile_returns_400(table: Any, profile: Any) -> None:
    body = json.dumps({"profile": profile, "events": [{}]})
    response = handler.lambda_handler({"body": body}, None)
    assert response["statusCode"] == 400
    assert table.scan()["Count"] == 0


@pytest.mark.parametrize(
    "event",
    [
        {"body": "not json"},
        {"body": "[1]"},
        {"body": ""},
        {"body": json.dumps({"profile": {"id": "p", "nickname": "A"}})},
        {
            "body": json.dumps(
                {"profile": {"id": "p", "nickname": "A"}, "events": [{}] * 101}
            )
        },
    ],
)
def test_bad_bodies_return_400(table: Any, event: dict[str, Any]) -> None:
    assert handler.lambda_handler(event, None)["statusCode"] == 400
    assert table.scan()["Count"] == 0


def test_oversize_body_returns_413(table: Any) -> None:
    response = handler.lambda_handler({"body": "x" * (256 * 1024 + 1)}, None)
    assert response["statusCode"] == 413
    assert table.scan()["Count"] == 0


def test_base64_body_is_decoded(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    event = api_event([make_event()])
    event["body"] = base64.b64encode(event["body"].encode()).decode()
    event["isBase64Encoded"] = True
    assert handler.lambda_handler(event, None)["statusCode"] == 200
    assert _item(table, "L#04") is not None


def test_bad_base64_returns_400(table: Any) -> None:
    event = {"body": "###", "isBase64Encoded": True}
    assert handler.lambda_handler(event, None)["statusCode"] == 400
    assert table.scan()["Count"] == 0


def test_events_expire_with_ttl(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    handler.lambda_handler(api_event([make_event()]), None)
    items = table.scan()["Items"]
    events = [i for i in items if i["SK"].startswith("E#")]
    assert len(events) == 1
    assert int(events[0]["ttl"]) > time.time() + 399 * 86400


def test_unexpected_dynamo_error_propagates(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    table.delete()
    with pytest.raises(handler.ClientError):
        handler.lambda_handler(api_event([make_event()]), None)


def test_highest_level_is_accepted(
    table: Any, make_event: MakeEvent, api_event: MakeApi
) -> None:
    events = [make_event(level=21), make_event("level_complete", level=21)]
    body = _body(handler.lambda_handler(api_event(events), None))
    assert body["accepted"] == 2
    assert _item(table, "L#21")["completed"] is True
