"""Explicitly configured S3-compatible offsite replication for recovery sets."""

import os
from pathlib import Path


def upload_recovery_set(backup_dir: Path) -> dict:
    if os.environ.get("BACKUP_OFFSITE_ENABLED", "false").lower() not in ("1", "true", "yes"):
        return {"status": "NOT_CONFIGURED", "detail": "Offsite replication is not enabled in environment."}
    required = {
        "bucket": os.environ.get("BACKUP_S3_BUCKET"),
        "access_key": os.environ.get("BACKUP_S3_ACCESS_KEY_ID"),
        "secret_key": os.environ.get("BACKUP_S3_SECRET_ACCESS_KEY"),
    }
    missing = [name for name, value in required.items() if not value]
    if missing:
        raise RuntimeError(f"Offsite backup enabled but missing configuration: {', '.join(missing)}")
    import boto3

    client = boto3.client(
        "s3",
        endpoint_url=os.environ.get("BACKUP_S3_ENDPOINT_URL") or None,
        region_name=os.environ.get("BACKUP_S3_REGION") or None,
        aws_access_key_id=required["access_key"],
        aws_secret_access_key=required["secret_key"],
    )
    prefix = os.environ.get("BACKUP_S3_PREFIX", "munashi-backups").strip("/")
    uploaded = []
    for local_file in sorted(p for p in backup_dir.rglob("*") if p.is_file()):
        relative = local_file.relative_to(backup_dir).as_posix()
        object_key = f"{prefix}/{backup_dir.name}/{relative}"
        client.upload_file(str(local_file), required["bucket"], object_key)
        remote = client.head_object(Bucket=required["bucket"], Key=object_key)
        if remote["ContentLength"] != local_file.stat().st_size:
            raise RuntimeError(f"Offsite upload size verification failed: {relative}")
        uploaded.append(object_key)
    return {"status": "VERIFIED", "bucket": required["bucket"], "objects": uploaded}
