import pyotp
import secrets
import string
from django.contrib.auth.hashers import make_password, check_password

def generate_mfa_secret():
    """Generate a base32 TOTP secret."""
    return pyotp.random_base32()

def get_totp_uri(secret: str, email: str):
    """Generate TOTP provisioning URI for Google Authenticator / Authy."""
    totp = pyotp.TOTP(secret)
    return totp.provisioning_uri(name=email, issuer_name="Munashi Toolbox")

def verify_totp(secret: str, code: str):
    """Verify a 6-digit TOTP code with time drift window."""
    if not secret or not code:
        return False
    totp = pyotp.TOTP(secret)
    return totp.verify(str(code).strip(), valid_window=1)

def generate_backup_codes(count=8):
    """Generate plaintext backup codes for user and hashed versions for storage."""
    alphabet = string.ascii_uppercase + string.digits
    raw_codes = []
    hashed_codes = []
    for _ in range(count):
        code = ''.join(secrets.choice(alphabet) for _ in range(10))
        # Format as XXXXX-XXXXX
        formatted = f"{code[:5]}-{code[5:]}"
        raw_codes.append(formatted)
        hashed_codes.append(make_password(formatted))
    return raw_codes, hashed_codes

def verify_backup_code(backup_codes_list, provided_code):
    """Verify a backup code against hashed list and remove if used."""
    cleaned = provided_code.strip().upper()
    for idx, hashed in enumerate(backup_codes_list):
        if check_password(cleaned, hashed):
            # Consume the backup code (one-time use)
            backup_codes_list.pop(idx)
            return True, backup_codes_list
    return False, backup_codes_list

