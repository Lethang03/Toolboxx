import re
from rest_framework.exceptions import PermissionDenied


PHONE_REGEX = re.compile(r'(\b0[35789]\d{8}\b|\b\+84[35789]\d{8}\b)')
ID_REGEX = re.compile(r'\b\d{9}\b|\b\d{12}\b')
EMAIL_REGEX = re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+')
SECRET_KEY_REGEX = re.compile(r'(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,})')


def redact_sensitive_prompt(text: str) -> str:
    """
    Sanitizes prompt input prior to sending to LLM / AI providers:
    Redacts phone numbers, national identification numbers, emails, API keys.
    """
    if not text:
        return ""
    sanitized = PHONE_REGEX.sub('[REDACTED_PHONE]', text)
    sanitized = ID_REGEX.sub('[REDACTED_ID]', sanitized)
    sanitized = EMAIL_REGEX.sub('[REDACTED_EMAIL]', sanitized)
    sanitized = SECRET_KEY_REGEX.sub('[REDACTED_SECRET]', sanitized)
    return sanitized


def validate_project_tenant(user, project):
    """
    Ensures user is an authorized member or owner of the project's organization.
    """
    if user.is_superuser:
        return
    org = project.organization
    is_member = org.members.filter(user=user).exists() or org.owner == user
    if not is_member:
        raise PermissionDenied("You do not have permission to access AI features for this project.")

