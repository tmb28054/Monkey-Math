"""Shared fixtures for backend tests."""

from __future__ import annotations

import time
from collections.abc import Callable, Iterator
from typing import Any

import boto3
import pytest
from moto import mock_aws

import handler

TABLE = "monkey-test"


@pytest.fixture(name="table")
def table_fixture(monkeypatch: pytest.MonkeyPatch) -> Iterator[Any]:
    """A mocked DynamoDB table matching the CloudFormation template."""
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("TABLE_NAME", TABLE)
    with mock_aws():
        handler._client.cache_clear()  # pylint: disable=protected-access
        resource = boto3.resource("dynamodb")
        resource.create_table(
            TableName=TABLE,
            KeySchema=[
                {"AttributeName": "PK", "KeyType": "HASH"},
                {"AttributeName": "SK", "KeyType": "RANGE"},
            ],
            AttributeDefinitions=[
                {"AttributeName": "PK", "AttributeType": "S"},
                {"AttributeName": "SK", "AttributeType": "S"},
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        yield resource.Table(TABLE)
        handler._client.cache_clear()  # pylint: disable=protected-access


@pytest.fixture(name="make_event")
def make_event_fixture() -> Callable[..., dict[str, Any]]:
    """Factory for valid events."""
    counter = {"n": 0}

    def _make(etype: str = "answer", **overrides: Any) -> dict[str, Any]:
        counter["n"] += 1
        event: dict[str, Any] = {
            "eventId": f"evt-{counter['n']}",
            "type": etype,
            "ts": int(time.time() * 1000) - 1000,
            "sessionId": "sess-1",
        }
        if etype == "answer":
            event.update(level=4, key="add:17+8", correct=True, ms=5200)
        elif etype == "session_end":
            event.update(activeSeconds=412)
        elif etype == "level_complete":
            event.pop("sessionId")
            event.update(level=4)
        event.update(overrides)
        return event

    return _make


@pytest.fixture(name="api_event")
def api_event_fixture() -> Callable[..., dict[str, Any]]:
    """Factory for API Gateway proxy events."""
    import json  # pylint: disable=import-outside-toplevel

    def _make(
        events: list[Any], nickname: str = "Bobo", profile_id: str = "p-1"
    ) -> dict[str, Any]:
        body = {
            "installId": "install-1",
            "profile": {"id": profile_id, "nickname": nickname, "avatar": "monkey-3"},
            "events": events,
        }
        return {"body": json.dumps(body), "isBase64Encoded": False}

    return _make
