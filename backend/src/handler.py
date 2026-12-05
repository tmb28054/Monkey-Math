"""Monkey Math events API: ``POST /v1/events``.

Stores events idempotently in DynamoDB, keeps daily rollups and level
progress, and emits CloudWatch EMF log lines for the dashboard.
"""

from __future__ import annotations

import base64
import binascii
import functools
import json
import os
import re
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

import boto3
from botocore.exceptions import ClientError

from emf import emit_answer_log, emit_metrics, safe_nickname

MAX_EVENTS = 100
MAX_BODY_BYTES = 256 * 1024
MAX_AGE_SECONDS = 14 * 24 * 3600
MAX_FUTURE_SECONDS = 24 * 3600
EVENT_TTL_SECONDS = 400 * 24 * 3600
LEVEL_COUNT = 21
LEVELS = range(1, LEVEL_COUNT + 1)
EVENT_TYPES = {"session_start", "session_end", "answer", "level_complete"}
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")

DynamoItem = dict[str, Any]


class ValidationError(ValueError):
    """Raised when a request or event does not meet the API rules."""


@dataclass(frozen=True)
class Profile:
    """A child profile as sent by the app."""

    profile_id: str
    nickname: str
    avatar: str


@functools.lru_cache(maxsize=1)
def _client() -> Any:
    return boto3.client("dynamodb")


def _response(status: int, body: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body),
    }


def _is_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _is_id(value: Any) -> bool:
    return isinstance(value, str) and ID_RE.match(value) is not None


def parse_profile(raw: Any) -> Profile:
    """Validate the profile block.

    Args:
        raw: The decoded ``profile`` value.

    Returns:
        The validated profile.

    Raises:
        ValidationError: If a field is missing or out of range.
    """
    if not isinstance(raw, dict):
        raise ValidationError("profile must be an object")
    if not _is_id(raw.get("id")):
        raise ValidationError("profile.id is invalid")
    nickname = raw.get("nickname")
    if not isinstance(nickname, str) or not 1 <= len(nickname.strip()) <= 20:
        raise ValidationError("profile.nickname must be 1-20 characters")
    avatar = raw.get("avatar", "")
    if not isinstance(avatar, str) or len(avatar) > 32:
        raise ValidationError("profile.avatar is invalid")
    return Profile(raw["id"], nickname.strip(), avatar)


def _check_common(event: dict[str, Any], now_ms: int) -> None:
    if not _is_id(event.get("eventId")):
        raise ValidationError("eventId is invalid")
    if event.get("type") not in EVENT_TYPES:
        raise ValidationError("unknown type")
    ts = event.get("ts")
    if not _is_int(ts):
        raise ValidationError("ts must be an integer (epoch ms)")
    if ts < now_ms - MAX_AGE_SECONDS * 1000:
        raise ValidationError("ts is too old")
    if ts > now_ms + MAX_FUTURE_SECONDS * 1000:
        raise ValidationError("ts is in the future")


def _check_answer(event: dict[str, Any]) -> None:
    key = event.get("key")
    if not isinstance(key, str) or not 1 <= len(key) <= 40:
        raise ValidationError("key must be 1-40 characters")
    if not isinstance(event.get("correct"), bool):
        raise ValidationError("correct must be a boolean")
    millis = event.get("ms")
    if not _is_int(millis) or not 0 <= millis <= 600000:
        raise ValidationError("ms must be 0-600000")


def validate_event(event: Any, now_ms: int) -> None:
    """Validate one event.

    Args:
        event: The decoded event.
        now_ms: Current time in epoch milliseconds.

    Raises:
        ValidationError: With the reason the event is rejected.
    """
    if not isinstance(event, dict):
        raise ValidationError("event must be an object")
    _check_common(event, now_ms)
    etype = event["type"]
    if etype != "level_complete" and not _is_id(event.get("sessionId")):
        raise ValidationError("sessionId is invalid")
    if etype in ("answer", "level_complete"):
        level = event.get("level")
        if not _is_int(level) or level not in LEVELS:
            raise ValidationError(f"level must be 1-{LEVEL_COUNT}")
    if etype == "answer":
        _check_answer(event)
    if etype == "session_end":
        secs = event.get("activeSeconds")
        if not _is_int(secs) or not 0 <= secs <= 86400:
            raise ValidationError("activeSeconds must be 0-86400")


def _num(value: int) -> DynamoItem:
    return {"N": str(value)}


def _str(value: str) -> DynamoItem:
    return {"S": value}


def _update(
    table: str, key: DynamoItem, expression: str, values: DynamoItem
) -> DynamoItem:
    return {
        "Update": {
            "TableName": table,
            "Key": key,
            "UpdateExpression": expression,
            "ExpressionAttributeValues": values,
        }
    }


def _event_put(
    table: str, partition: DynamoItem, event: dict[str, Any], now_s: int
) -> DynamoItem:
    item = {
        "PK": partition,
        "SK": _str(f"E#{event['ts']:013d}#{event['eventId']}"),
        "type": _str(event["type"]),
        "ts": _num(event["ts"]),
        "payload": _str(json.dumps(event, separators=(",", ":"))),
        "ttl": _num(now_s + EVENT_TTL_SECONDS),
    }
    return {
        "Put": {
            "TableName": table,
            "Item": item,
            "ConditionExpression": "attribute_not_exists(PK)",
        }
    }


def _profile_update(
    table: str, partition: DynamoItem, profile: Profile, now_s: int
) -> DynamoItem:
    return _update(
        table,
        {"PK": partition, "SK": _str("META")},
        "SET nickname = :nick, avatar = :avatar, lastSeen = :now, "
        "firstSeen = if_not_exists(firstSeen, :now)",
        {
            ":nick": _str(profile.nickname),
            ":avatar": _str(profile.avatar),
            ":now": _num(now_s),
        },
    )


def _effects(
    table: str, partition: DynamoItem, event: dict[str, Any]
) -> list[DynamoItem]:
    """Rollup and progress updates for an event type."""
    etype = event["type"]
    day = datetime.fromtimestamp(event["ts"] / 1000, tz=timezone.utc)
    day_key = {"PK": partition, "SK": _str(f"D#{day:%Y-%m-%d}")}
    if etype == "session_end":
        values = {":secs": _num(event["activeSeconds"]), ":one": _num(1)}
        expr = "ADD activeSeconds :secs, sessions :one"
        return [_update(table, day_key, expr, values)]
    if etype == "answer":
        values = {":one": _num(1), ":c": _num(1 if event["correct"] else 0)}
        level_key = {"PK": partition, "SK": _str(f"L#{event['level']:02d}")}
        return [
            _update(table, day_key, "ADD answers :one, correct :c", values),
            _update(table, level_key, "ADD answers :one, correctCount :c", values),
        ]
    if etype == "level_complete":
        level_key = {"PK": partition, "SK": _str(f"L#{event['level']:02d}")}
        values = {":t": {"BOOL": True}, ":ts": _num(event["ts"])}
        expr = "SET completed = :t, completedAt = :ts"
        return [_update(table, level_key, expr, values)]
    return []


def build_transaction(
    table: str, profile: Profile, event: dict[str, Any], now_s: int
) -> list[DynamoItem]:
    """Build the DynamoDB transaction for one event.

    The first item is the conditional put that detects duplicates.

    Args:
        table: Table name.
        profile: The sending profile.
        event: A validated event.
        now_s: Current time in epoch seconds.

    Returns:
        The transaction items.
    """
    partition = _str(f"P#{profile.profile_id}")
    return [
        _event_put(table, partition, event, now_s),
        _profile_update(table, partition, profile, now_s),
        *_effects(table, partition, event),
    ]


def store_event(
    table: str, profile: Profile, event: dict[str, Any], now_s: int
) -> bool:
    """Write one event.

    Args:
        table: Table name.
        profile: The sending profile.
        event: A validated event.
        now_s: Current time in epoch seconds.

    Returns:
        True when the event was new, False when it was a duplicate.

    Raises:
        ClientError: For any failure other than a duplicate.
    """
    items = build_transaction(table, profile, event, now_s)
    try:
        _client().transact_write_items(TransactItems=items)
    except ClientError as err:
        if err.response["Error"]["Code"] == "TransactionCanceledException":
            reasons = err.response.get("CancellationReasons", [])
            if reasons and reasons[0].get("Code") == "ConditionalCheckFailed":
                return False
        raise
    return True


def _parse_body(event: dict[str, Any]) -> dict[str, Any]:
    body = event.get("body") or ""
    try:
        if event.get("isBase64Encoded"):
            body = base64.b64decode(body).decode("utf-8")
        data = json.loads(body)
    except (ValueError, binascii.Error) as err:
        raise ValidationError("body must be JSON") from err
    if not isinstance(data, dict):
        raise ValidationError("body must be an object")
    return data


def lambda_handler(event: dict[str, Any], _context: Any) -> dict[str, Any]:
    """API Gateway proxy entry point.

    Args:
        event: The API Gateway proxy event.
        _context: Lambda context, unused.

    Returns:
        An API Gateway proxy response.
    """
    raw = event.get("body") or ""
    if len(raw.encode("utf-8")) > MAX_BODY_BYTES:
        return _response(413, {"error": "body too large"})
    try:
        data = _parse_body(event)
        profile = parse_profile(data.get("profile"))
        events = data.get("events")
        if not isinstance(events, list) or not 1 <= len(events) <= MAX_EVENTS:
            raise ValidationError(f"events must be a list of 1-{MAX_EVENTS}")
    except ValidationError as err:
        return _response(400, {"error": str(err)})

    table = os.environ["TABLE_NAME"]
    now_s = int(time.time())
    nick = safe_nickname(profile.nickname)
    accepted = 0
    duplicates = 0
    rejected: list[dict[str, Any]] = []
    for item in events:
        try:
            validate_event(item, now_s * 1000)
        except ValidationError as err:
            event_id = item.get("eventId") if isinstance(item, dict) else None
            rejected.append({"eventId": event_id, "reason": str(err)})
            continue
        if store_event(table, profile, item, now_s):
            accepted += 1
            emit_metrics(nick, item)
            if item["type"] == "answer":
                emit_answer_log(nick, item)
        else:
            duplicates += 1
    return _response(
        200, {"accepted": accepted, "duplicates": duplicates, "rejected": rejected}
    )
