import hmac
import hashlib
import time
import secrets


def generate_webhook_secret() -> str:
    """Generate a secure cryptographic webhook secret."""
    return f"whsec_{secrets.token_hex(24)}"


def compute_signature(secret: str, payload_bytes: bytes, timestamp: str = None) -> tuple[str, str]:
    """
    Compute HMAC-SHA256 signature over timestamp.payload_bytes.
    Returns (header_value, timestamp).
    """
    if timestamp is None:
        timestamp = str(int(time.time()))

    signed_payload = f"{timestamp}.".encode('utf-8') + payload_bytes
    sig = hmac.new(secret.encode('utf-8'), signed_payload, hashlib.sha256).hexdigest()
    header_val = f"t={timestamp},v1={sig}"
    return header_val, timestamp


def verify_signature(secret: str, header_val: str, payload_bytes: bytes, tolerance_seconds: int = 300) -> bool:
    """
    Verify HMAC-SHA256 signature from X-Munashi-Signature header.
    Tolerance defaults to 5 minutes to prevent replay attacks.
    """
    if not header_val or not secret:
        return False

    parts = dict(item.split('=', 1) for item in header_val.split(',') if '=' in item)
    timestamp_str = parts.get('t')
    signature = parts.get('v1')

    if not timestamp_str or not signature:
        return False

    try:
        ts = int(timestamp_str)
        now = int(time.time())
        if abs(now - ts) > tolerance_seconds:
            return False
    except ValueError:
        return False

    signed_payload = f"{timestamp_str}.".encode('utf-8') + payload_bytes
    expected_sig = hmac.new(secret.encode('utf-8'), signed_payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(signature, expected_sig)

