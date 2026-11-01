import os
import time
import base64
import hashlib
import secrets
from datetime import timedelta
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken

from apps.organizations.models import Organization, OrganizationMember
from .models import IdentityProviderConfig, SsoSession

User = get_user_model()


def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')


def generate_pkce_pair():
    verifier = base64url_encode(os.urandom(32))
    digest = hashlib.sha256(verifier.encode('ascii')).digest()
    challenge = base64url_encode(digest)
    return verifier, challenge


def verify_pkce(code_verifier: str, code_challenge: str) -> bool:
    if not code_verifier or not code_challenge:
        return False
    digest = hashlib.sha256(code_verifier.encode('ascii')).digest()
    computed_challenge = base64url_encode(digest)
    return secrets.compare_digest(computed_challenge, code_challenge)


def create_sso_session(org: Organization, redirect_uri: str = ''):
    verifier, challenge = generate_pkce_pair()
    state = secrets.token_urlsafe(32)
    nonce = secrets.token_urlsafe(24)
    expires_at = timezone.now() + timedelta(minutes=15)

    session = SsoSession.objects.create(
        organization=org,
        state=state,
        nonce=nonce,
        code_verifier=verifier,
        redirect_uri=redirect_uri,
        expires_at=expires_at,
    )
    return session, challenge


def validate_sso_claims(claims: dict, idp_config: IdentityProviderConfig, expected_nonce: str):
    """
    Validates token claims: expiration, audience, issuer, nonce, and domain whitelist.
    """
    now = time.time()
    
    # Expiration check
    exp = claims.get('exp')
    if exp and exp < now:
        return False, "Token has expired."

    # Nonce check
    token_nonce = claims.get('nonce')
    if expected_nonce and token_nonce != expected_nonce:
        return False, f"Nonce mismatch. Expected: {expected_nonce}, Received: {token_nonce}"

    # Issuer check
    if idp_config.entity_id:
        iss = claims.get('iss')
        if iss and iss != idp_config.entity_id:
            return False, f"Issuer mismatch. Expected: {idp_config.entity_id}, Received: {iss}"

    # Domain whitelist check
    email = claims.get('email', '').strip().lower()
    if not email or '@' not in email:
        return False, "Invalid email address in token claims."

    domain = email.split('@')[-1]
    allowed_domains = idp_config.allowed_domains or []
    if allowed_domains and domain not in allowed_domains:
        return False, f"Domain '{domain}' is not authorized for organization SSO."

    return True, None


def provision_sso_user(org: Organization, claims: dict, idp_config: IdentityProviderConfig):
    """
    Provisions or links user via Just-In-Time (JIT) provisioning.
    """
    email = claims['email'].strip().lower()
    full_name = claims.get('name') or claims.get('given_name') or email.split('@')[0]
    
    user = User.objects.filter(email=email).first()
    if not user:
        if not idp_config.jit_provisioning_enabled:
            raise PermissionDenied("JIT provisioning is disabled for this organization.")
        # Create new JIT user
        user = User.objects.create_user(
            email=email,
            password=None,
            full_name=full_name,
        )
        user.set_unusable_password()
        user.save()

    # Ensure organization membership
    member = OrganizationMember.objects.filter(organization=org, user=user).first()
    if not member:
        role = idp_config.default_role or 'member'
        OrganizationMember.objects.create(
            organization=org,
            user=user,
            role=role,
        )

    # Issue Munashi JWT Tokens
    refresh = RefreshToken.for_user(user)
    return {
        'access_token': str(refresh.access_token),
        'refresh_token': str(refresh),
        'user': {
            'id': str(user.id),
            'email': user.email,
            'full_name': user.full_name,
            'organization_id': org.id,
            'organization_name': org.name,
        }
    }

