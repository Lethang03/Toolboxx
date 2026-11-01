"""Streaming authenticated encryption and key rotation for backup artifacts."""

import base64
import hashlib
import os
from pathlib import Path

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

MAGIC = b"MUNASHI-AES256-GCM\x01"
NONCE_SIZE = 12
TAG_SIZE = 16
CHUNK_SIZE = 1024 * 1024


def _decode_key(value: str) -> bytes:
    try:
        key = base64.urlsafe_b64decode(value.strip().encode("ascii"))
    except Exception as exc:
        raise RuntimeError("Backup encryption keys must be URL-safe base64.") from exc
    if len(key) != 32:
        raise RuntimeError("Each backup encryption key must decode to exactly 32 bytes.")
    return key


def load_keys() -> list[bytes]:
    """Load active-first keys. Old keys remain available for rotation/decryption."""
    values = [v.strip() for v in os.environ.get("BACKUP_ENCRYPTION_KEYS", "").split(",") if v.strip()]
    legacy_value = os.environ.get("BACKUP_ENCRYPTION_KEY", "").strip()
    if legacy_value and legacy_value not in values:
        values.append(legacy_value)
    key_file = os.environ.get("BACKUP_ENCRYPTION_KEY_FILE", "").strip()
    if key_file:
        values.extend(v.strip() for v in Path(key_file).read_text(encoding="utf-8").splitlines() if v.strip())
    if not values:
        raise RuntimeError(
            "No backup encryption key configured. Set BACKUP_ENCRYPTION_KEYS (active key first) "
            "or BACKUP_ENCRYPTION_KEY_FILE; keys are never derived from Django SECRET_KEY."
        )
    return [_decode_key(v) for v in values]


def key_id(key: bytes) -> str:
    return hashlib.sha256(key).hexdigest()[:16]


def encrypt_file(source: Path, destination: Path) -> tuple[str, str]:
    """Stream AES-256-GCM encryption and return (ciphertext SHA-256, key id)."""
    key = load_keys()[0]
    nonce = os.urandom(NONCE_SIZE)
    encryptor = Cipher(algorithms.AES(key), modes.GCM(nonce)).encryptor()
    digest = hashlib.sha256()
    with source.open("rb") as src, destination.open("wb") as dst:
        header = MAGIC + nonce
        dst.write(header)
        digest.update(header)
        while chunk := src.read(CHUNK_SIZE):
            encrypted = encryptor.update(chunk)
            dst.write(encrypted)
            digest.update(encrypted)
        tail = encryptor.finalize()
        if tail:
            dst.write(tail)
            digest.update(tail)
        dst.write(encryptor.tag)
        digest.update(encryptor.tag)
    return digest.hexdigest(), key_id(key)


def decrypt_file(source: Path, destination: Path, expected_key_id: str | None = None) -> str:
    """Stream AES-256-GCM decryption, trying retained rotation keys if necessary."""
    size = source.stat().st_size
    header_size = len(MAGIC) + NONCE_SIZE
    if size < header_size + TAG_SIZE:
        raise RuntimeError("Encrypted backup is truncated.")
    with source.open("rb") as src:
        if src.read(len(MAGIC)) != MAGIC:
            raise RuntimeError("Unsupported encrypted backup format.")
        nonce = src.read(NONCE_SIZE)
        src.seek(-TAG_SIZE, 2)
        tag = src.read(TAG_SIZE)

    keys = load_keys()
    if expected_key_id:
        keys.sort(key=lambda candidate: key_id(candidate) != expected_key_id)
    last_error = None
    for key in keys:
        try:
            decryptor = Cipher(algorithms.AES(key), modes.GCM(nonce, tag)).decryptor()
            digest = hashlib.sha256()
            with source.open("rb") as src, destination.open("wb") as dst:
                src.seek(header_size)
                remaining = size - header_size - TAG_SIZE
                while remaining:
                    chunk = src.read(min(CHUNK_SIZE, remaining))
                    if not chunk:
                        raise RuntimeError("Encrypted backup is truncated.")
                    remaining -= len(chunk)
                    plain = decryptor.update(chunk)
                    dst.write(plain)
                    digest.update(plain)
                tail = decryptor.finalize()
                if tail:
                    dst.write(tail)
                    digest.update(tail)
            return digest.hexdigest()
        except Exception as exc:
            last_error = exc
            destination.unlink(missing_ok=True)
    raise RuntimeError("No configured backup key could authenticate this artifact.") from last_error
