"""Deploy the Monkey Math backend and write the app's API config.

Usage:
    python scripts/deploy.py --profile botthouse --region us-east-1

Steps: zip the Lambda, upload it to an artifacts bucket, create or update the
CloudFormation stack, then write ``app/src/config/generated.ts`` with the API
URL and key. Nothing is deployed until this script is run.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import logging
import sys
import zipfile
from pathlib import Path
from typing import Any

import boto3
from botocore.exceptions import ClientError

LOG = logging.getLogger("deploy")
ROOT = Path(__file__).resolve().parent.parent
BACKEND = ROOT / "backend"
CONFIG_PATH = ROOT / "app" / "src" / "config" / "generated.ts"
FIXED_ZIP_TIME = (2026, 1, 1, 0, 0, 0)


class DeployError(RuntimeError):
    """Raised when a deployment step fails."""


def build_zip(src_dir: Path) -> bytes:
    """Zip the Lambda source deterministically.

    Args:
        src_dir: Directory holding the ``.py`` files.

    Returns:
        The zip file bytes. The same source always gives the same bytes.

    Raises:
        DeployError: If there are no Python files.
    """
    files = sorted(src_dir.glob("*.py"))
    if not files:
        raise DeployError(f"no .py files in {src_dir}")
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            info = zipfile.ZipInfo(path.name, FIXED_ZIP_TIME)
            info.external_attr = 0o644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, path.read_bytes())
    return buffer.getvalue()


def zip_key(data: bytes) -> str:
    """Return the S3 key for a Lambda zip.

    Args:
        data: The zip bytes.

    Returns:
        A key that changes whenever the code changes.
    """
    return f"lambda/{hashlib.sha256(data).hexdigest()[:16]}.zip"


def ensure_bucket(s3_client: Any, bucket: str, region: str) -> None:
    """Create the artifacts bucket (private, encrypted) if it does not exist.

    Args:
        s3_client: A boto3 S3 client.
        bucket: Bucket name.
        region: AWS region.
    """
    try:
        s3_client.head_bucket(Bucket=bucket)
        return
    except ClientError as err:
        if err.response["Error"]["Code"] not in ("404", "NoSuchBucket"):
            raise
    args: dict[str, Any] = {"Bucket": bucket}
    if region != "us-east-1":
        args["CreateBucketConfiguration"] = {"LocationConstraint": region}
    s3_client.create_bucket(**args)
    s3_client.put_public_access_block(
        Bucket=bucket,
        PublicAccessBlockConfiguration={
            "BlockPublicAcls": True,
            "IgnorePublicAcls": True,
            "BlockPublicPolicy": True,
            "RestrictPublicBuckets": True,
        },
    )
    s3_client.put_bucket_encryption(
        Bucket=bucket,
        ServerSideEncryptionConfiguration={
            "Rules": [
                {"ApplyServerSideEncryptionByDefault": {"SSEAlgorithm": "AES256"}}
            ]
        },
    )
    LOG.info("created bucket %s", bucket)


def stack_status(cfn: Any, stack_name: str) -> str | None:
    """Return the stack's status, or None when it does not exist.

    Args:
        cfn: A boto3 CloudFormation client.
        stack_name: Stack name.

    Returns:
        The CloudFormation status string, or None.
    """
    try:
        stacks = cfn.describe_stacks(StackName=stack_name)["Stacks"]
    except ClientError as err:
        if "does not exist" in err.response["Error"]["Message"]:
            return None
        raise
    return str(stacks[0].get("StackStatus", "UNKNOWN"))


def stack_exists(cfn: Any, stack_name: str) -> bool:
    """Return True when the stack exists.

    Args:
        cfn: A boto3 CloudFormation client.
        stack_name: Stack name.

    Returns:
        Whether the stack exists.
    """
    return stack_status(cfn, stack_name) is not None


def clear_failed_stack(cfn: Any, stack_name: str) -> None:
    """Delete a stack whose first create failed, since it cannot be updated.

    Only ``ROLLBACK_COMPLETE`` stacks are removed. They hold no live resources.

    Args:
        cfn: A boto3 CloudFormation client.
        stack_name: Stack name.
    """
    if stack_status(cfn, stack_name) == "ROLLBACK_COMPLETE":
        LOG.info("removing failed first attempt of %s", stack_name)
        cfn.delete_stack(StackName=stack_name)
        cfn.get_waiter("stack_delete_complete").wait(StackName=stack_name)


def deploy_stack(
    cfn: Any, stack_name: str, template: str, parameters: dict[str, str]
) -> None:
    """Create or update the stack and wait for it to finish.

    Args:
        cfn: A boto3 CloudFormation client.
        stack_name: Stack name.
        template: Template body.
        parameters: Template parameters.

    Raises:
        DeployError: If the stack operation fails.
    """
    args = {
        "StackName": stack_name,
        "TemplateBody": template,
        "Capabilities": ["CAPABILITY_IAM"],
        "Parameters": [
            {"ParameterKey": k, "ParameterValue": v} for k, v in parameters.items()
        ],
    }
    clear_failed_stack(cfn, stack_name)
    if stack_exists(cfn, stack_name):
        try:
            cfn.update_stack(**args)
        except ClientError as err:
            if "No updates are to be performed" in err.response["Error"]["Message"]:
                LOG.info("stack is already up to date")
                return
            raise
        waiter = cfn.get_waiter("stack_update_complete")
    else:
        cfn.create_stack(**args)
        waiter = cfn.get_waiter("stack_create_complete")
    LOG.info("waiting for stack %s", stack_name)
    try:
        waiter.wait(StackName=stack_name)
    except Exception as err:  # waiter raises WaiterError; show stack events
        raise DeployError(f"stack operation failed: {err}") from err


def stack_outputs(cfn: Any, stack_name: str) -> dict[str, str]:
    """Return the stack outputs.

    Args:
        cfn: A boto3 CloudFormation client.
        stack_name: Stack name.

    Returns:
        Output key to value.
    """
    stack = cfn.describe_stacks(StackName=stack_name)["Stacks"][0]
    return {o["OutputKey"]: o["OutputValue"] for o in stack.get("Outputs", [])}


def render_config(api_url: str, api_key: str) -> str:
    """Render the TypeScript config module for the app.

    Args:
        api_url: Base API URL.
        api_key: API key value.

    Returns:
        TypeScript source.
    """
    return (
        "// Generated by scripts/deploy.py. Do not edit or commit.\n"
        f"export const API_URL = {api_url!r};\n"
        f"export const API_KEY = {api_key!r};\n"
    ).replace("'", '"')


def write_config(path: Path, api_url: str, api_key: str) -> None:
    """Write the app config file.

    Args:
        path: Destination file.
        api_url: Base API URL.
        api_key: API key value.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(render_config(api_url, api_key), encoding="utf-8")


def parse_args(argv: list[str]) -> argparse.Namespace:
    """Parse command-line arguments.

    Args:
        argv: Arguments without the program name.

    Returns:
        Parsed arguments.
    """
    parser = argparse.ArgumentParser(description="Deploy the Monkey Math backend.")
    parser.add_argument("--profile", default="botthouse")
    parser.add_argument("--region", default="us-east-1")
    parser.add_argument("--stack-name", default="monkey-math")
    parser.add_argument("--alarm-email", default="")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    """Run the deployment.

    Args:
        argv: Arguments, defaults to ``sys.argv``.

    Returns:
        Process exit code.
    """
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    args = parse_args(sys.argv[1:] if argv is None else argv)
    session = boto3.Session(profile_name=args.profile, region_name=args.region)
    account = session.client("sts").get_caller_identity()["Account"]
    bucket = f"{args.stack_name}-artifacts-{account}-{args.region}"
    data = build_zip(BACKEND / "src")
    key = zip_key(data)
    s3_client = session.client("s3")
    ensure_bucket(s3_client, bucket, args.region)
    s3_client.put_object(Bucket=bucket, Key=key, Body=data)
    cfn = session.client("cloudformation")
    template = (BACKEND / "template.yaml").read_text(encoding="utf-8")
    deploy_stack(
        cfn,
        args.stack_name,
        template,
        {
            "StackNamePrefix": args.stack_name,
            "CodeBucket": bucket,
            "CodeKey": key,
            "AlarmEmail": args.alarm_email,
        },
    )
    outputs = stack_outputs(cfn, args.stack_name)
    key_info = session.client("apigateway").get_api_key(
        apiKey=outputs["ApiKeyId"], includeValue=True
    )
    write_config(CONFIG_PATH, outputs["ApiUrl"], key_info["value"])
    LOG.info("API URL: %s", outputs["ApiUrl"])
    LOG.info("Dashboard: %s", outputs["DashboardUrl"])
    LOG.info("Wrote %s", CONFIG_PATH)
    return 0


if __name__ == "__main__":
    sys.exit(main())
