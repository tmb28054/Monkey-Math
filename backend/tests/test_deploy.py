"""Tests for scripts/deploy.py. Nothing here touches real AWS."""
# Test names describe the behaviour, so per-test docstrings add nothing.
# pylint: disable=missing-function-docstring

from __future__ import annotations

import zipfile
from io import BytesIO
from pathlib import Path
from unittest.mock import MagicMock

import boto3
import pytest
from botocore.exceptions import ClientError
from moto import mock_aws

import deploy

SRC = Path(__file__).resolve().parent.parent / "src"


def _error(code: str, message: str = "") -> ClientError:
    return ClientError({"Error": {"Code": code, "Message": message}}, "op")


@pytest.mark.smoke
def test_smoke_zip_is_deterministic_and_complete() -> None:
    """The Lambda zip holds the handler and is byte-identical across builds."""
    first = deploy.build_zip(SRC)
    second = deploy.build_zip(SRC)
    assert first == second
    with zipfile.ZipFile(BytesIO(first)) as archive:
        assert sorted(archive.namelist()) == ["emf.py", "handler.py"]
    assert deploy.zip_key(first).startswith("lambda/")


def test_zip_key_changes_with_content() -> None:
    assert deploy.zip_key(b"a") != deploy.zip_key(b"b")


def test_build_zip_requires_python_files(tmp_path: Path) -> None:
    with pytest.raises(deploy.DeployError):
        deploy.build_zip(tmp_path)


@mock_aws
def test_ensure_bucket_creates_once(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    s3_client = boto3.client("s3", region_name="us-east-1")
    deploy.ensure_bucket(s3_client, "my-bucket", "us-east-1")
    deploy.ensure_bucket(s3_client, "my-bucket", "us-east-1")
    names = [b["Name"] for b in s3_client.list_buckets()["Buckets"]]
    assert names == ["my-bucket"]
    block = s3_client.get_public_access_block(Bucket="my-bucket")
    assert block["PublicAccessBlockConfiguration"]["BlockPublicAcls"] is True


@mock_aws
def test_ensure_bucket_other_region(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    s3_client = boto3.client("s3", region_name="eu-west-1")
    deploy.ensure_bucket(s3_client, "eu-bucket", "eu-west-1")
    location = s3_client.get_bucket_location(Bucket="eu-bucket")
    assert location["LocationConstraint"] == "eu-west-1"


def test_ensure_bucket_reraises_other_errors() -> None:
    client = MagicMock()
    client.head_bucket.side_effect = _error("403")
    with pytest.raises(ClientError):
        deploy.ensure_bucket(client, "b", "us-east-1")


def test_stack_exists() -> None:
    cfn = MagicMock()
    assert deploy.stack_exists(cfn, "s") is True
    cfn.describe_stacks.side_effect = _error("ValidationError", "Stack does not exist")
    assert deploy.stack_exists(cfn, "s") is False
    cfn.describe_stacks.side_effect = _error("AccessDenied", "nope")
    with pytest.raises(ClientError):
        deploy.stack_exists(cfn, "s")


def test_deploy_creates_new_stack() -> None:
    cfn = MagicMock()
    cfn.describe_stacks.side_effect = _error("ValidationError", "Stack does not exist")
    deploy.deploy_stack(cfn, "s", "T", {"A": "1"})
    cfn.create_stack.assert_called_once()
    kwargs = cfn.create_stack.call_args.kwargs
    assert kwargs["Parameters"] == [{"ParameterKey": "A", "ParameterValue": "1"}]
    assert kwargs["Capabilities"] == ["CAPABILITY_IAM"]
    cfn.get_waiter.assert_called_with("stack_create_complete")


def test_deploy_updates_existing_stack() -> None:
    cfn = MagicMock()
    deploy.deploy_stack(cfn, "s", "T", {})
    cfn.update_stack.assert_called_once()
    cfn.get_waiter.assert_called_with("stack_update_complete")


def test_deploy_no_changes_is_not_an_error() -> None:
    cfn = MagicMock()
    cfn.update_stack.side_effect = _error(
        "ValidationError", "No updates are to be performed."
    )
    deploy.deploy_stack(cfn, "s", "T", {})
    cfn.get_waiter.assert_not_called()


def test_deploy_update_error_propagates() -> None:
    cfn = MagicMock()
    cfn.update_stack.side_effect = _error("AccessDenied", "nope")
    with pytest.raises(ClientError):
        deploy.deploy_stack(cfn, "s", "T", {})


def test_deploy_wait_failure_becomes_deploy_error() -> None:
    cfn = MagicMock()
    cfn.get_waiter.return_value.wait.side_effect = RuntimeError("rolled back")
    with pytest.raises(deploy.DeployError):
        deploy.deploy_stack(cfn, "s", "T", {})


def test_stack_outputs() -> None:
    cfn = MagicMock()
    cfn.describe_stacks.return_value = {
        "Stacks": [{"Outputs": [{"OutputKey": "ApiUrl", "OutputValue": "u"}]}]
    }
    assert deploy.stack_outputs(cfn, "s") == {"ApiUrl": "u"}
    cfn.describe_stacks.return_value = {"Stacks": [{}]}
    assert deploy.stack_outputs(cfn, "s") == {}


def test_config_is_written(tmp_path: Path) -> None:
    path = tmp_path / "cfg" / "generated.ts"
    deploy.write_config(path, "https://x/prod", "abc123")
    text = path.read_text(encoding="utf-8")
    assert 'export const API_URL = "https://x/prod";' in text
    assert 'export const API_KEY = "abc123";' in text


def test_parse_args_defaults() -> None:
    args = deploy.parse_args([])
    assert (args.profile, args.region, args.stack_name) == (
        "botthouse",
        "us-east-1",
        "monkey-math",
    )


def test_main_runs_all_steps(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    session = MagicMock()
    clients = {
        name: MagicMock() for name in ("sts", "s3", "cloudformation", "apigateway")
    }
    session.client.side_effect = clients.__getitem__
    clients["sts"].get_caller_identity.return_value = {"Account": "123456789012"}
    clients["s3"].head_bucket.return_value = {}
    cfn = clients["cloudformation"]
    cfn.describe_stacks.return_value = {
        "Stacks": [
            {
                "StackStatus": "UPDATE_COMPLETE",
                "Outputs": [
                    {"OutputKey": "ApiUrl", "OutputValue": "https://api/prod"},
                    {"OutputKey": "ApiKeyId", "OutputValue": "kid"},
                    {"OutputKey": "DashboardUrl", "OutputValue": "https://dash"},
                ],
            }
        ]
    }
    clients["apigateway"].get_api_key.return_value = {"value": "secret-key"}
    monkeypatch.setattr(deploy.boto3, "Session", MagicMock(return_value=session))
    config = tmp_path / "generated.ts"
    monkeypatch.setattr(deploy, "CONFIG_PATH", config)

    assert deploy.main(["--alarm-email", "a@example.com"]) == 0

    params = cfn.update_stack.call_args.kwargs["Parameters"]
    by_key = {p["ParameterKey"]: p["ParameterValue"] for p in params}
    assert by_key["AlarmEmail"] == "a@example.com"
    assert by_key["CodeBucket"] == "monkey-math-artifacts-123456789012-us-east-1"
    assert by_key["CodeKey"].startswith("lambda/")
    clients["s3"].put_object.assert_called_once()
    assert 'API_KEY = "secret-key"' in config.read_text(encoding="utf-8")


def test_stack_status() -> None:
    cfn = MagicMock()
    cfn.describe_stacks.return_value = {"Stacks": [{"StackStatus": "CREATE_COMPLETE"}]}
    assert deploy.stack_status(cfn, "s") == "CREATE_COMPLETE"
    cfn.describe_stacks.return_value = {"Stacks": [{}]}
    assert deploy.stack_status(cfn, "s") == "UNKNOWN"


def test_failed_first_attempt_is_removed_before_creating() -> None:
    cfn = MagicMock()
    cfn.describe_stacks.side_effect = [
        {"Stacks": [{"StackStatus": "ROLLBACK_COMPLETE"}]},
        _error("ValidationError", "Stack does not exist"),
    ]
    deploy.deploy_stack(cfn, "s", "T", {})
    cfn.delete_stack.assert_called_once_with(StackName="s")
    cfn.create_stack.assert_called_once()


def test_healthy_stack_is_never_deleted() -> None:
    cfn = MagicMock()
    cfn.describe_stacks.return_value = {"Stacks": [{"StackStatus": "UPDATE_COMPLETE"}]}
    deploy.clear_failed_stack(cfn, "s")
    cfn.delete_stack.assert_not_called()
