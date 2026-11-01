import uuid
from django.db import models
from apps.organizations.models import Organization


def generate_idp_id():
    return f"idp-{uuid.uuid4().hex[:14]}"


def generate_sso_session_id():
    return f"ssosess-{uuid.uuid4().hex[:14]}"


class IdentityProviderConfig(models.Model):
    PROTOCOL_CHOICES = (
        ('oidc', 'OpenID Connect (OIDC / OAuth 2.0)'),
        ('saml2', 'SAML 2.0 Enterprise'),
    )

    id = models.CharField(max_length=64, primary_key=True, default=generate_idp_id)
    organization = models.OneToOneField(
        Organization,
        on_delete=models.CASCADE,
        related_name='idp_config'
    )
    name = models.CharField(max_length=128, default='Enterprise IdP')
    protocol = models.CharField(max_length=16, choices=PROTOCOL_CHOICES, default='oidc')
    entity_id = models.CharField(max_length=255, default='https://idp.munashi.org/saml2/metadata')
    sso_login_url = models.CharField(max_length=512, default='https://idp.munashi.org/saml2/sso')
    x509_cert = models.TextField(blank=True, default='')
    client_id = models.CharField(max_length=255, blank=True, default='')
    client_secret = models.CharField(max_length=255, blank=True, default='')
    
    # Allowed domains e.g. ["munashi.org", "unicef.org"]
    allowed_domains = models.JSONField(default=list, blank=True)
    default_role = models.CharField(max_length=32, default='member')
    is_enabled = models.BooleanField(default=False)
    jit_provisioning_enabled = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'munashi_sso_idp_configs'

    def __str__(self):
        return f"IdP({self.organization.name}, protocol={self.protocol}, enabled={self.is_enabled})"


class SsoSession(models.Model):
    id = models.CharField(max_length=64, primary_key=True, default=generate_sso_session_id)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='sso_sessions')
    state = models.CharField(max_length=128, unique=True, db_index=True)
    nonce = models.CharField(max_length=128)
    code_verifier = models.CharField(max_length=128, blank=True, default='')
    redirect_uri = models.CharField(max_length=512, default='')
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'munashi_sso_sessions'
        indexes = [
            models.Index(fields=['state', 'is_used', 'expires_at']),
        ]

    def __str__(self):
        return f"SsoSession({self.state}, org={self.organization.name}, used={self.is_used})"

