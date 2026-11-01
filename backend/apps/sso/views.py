import time
from urllib.parse import urlencode
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny

from apps.organizations.models import Organization, OrganizationMember
from .models import IdentityProviderConfig, SsoSession
from .serializers import (
    IdentityProviderConfigSerializer,
    SsoInitiateRequestSerializer,
    SsoCallbackRequestSerializer,
)
from .oidc import (
    create_sso_session,
    validate_sso_claims,
    provision_sso_user,
    verify_pkce,
)


class OrganizationIdpConfigAPIView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = IdentityProviderConfigSerializer

    def get(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        # Check permissions
        if not request.user.is_superuser:
            membership = OrganizationMember.objects.filter(organization=org, user=request.user).first()
            if not membership or membership.role not in ['owner', 'admin']:
                if org.owner != request.user:
                    return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        idp_config, _ = IdentityProviderConfig.objects.get_or_create(
            organization=org,
            defaults={
                'name': f"{org.name} SSO",
                'entity_id': 'https://idp.munashi.org/saml2/metadata',
                'sso_login_url': 'https://idp.munashi.org/saml2/sso',
                'allowed_domains': ['munashi.org'],
                'is_enabled': False,
            }
        )
        return Response(IdentityProviderConfigSerializer(idp_config).data, status=status.HTTP_200_OK)

    def put(self, request, org_id):
        org = get_object_or_404(Organization, id=org_id)
        if not request.user.is_superuser:
            membership = OrganizationMember.objects.filter(organization=org, user=request.user).first()
            if not membership or membership.role not in ['owner', 'admin']:
                if org.owner != request.user:
                    return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        idp_config, _ = IdentityProviderConfig.objects.get_or_create(organization=org)
        serializer = IdentityProviderConfigSerializer(idp_config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            'message': 'Cấu hình SSO đã lưu thành công.',
            'config': serializer.data,
            'is_enabled': idp_config.is_enabled,
        }, status=status.HTTP_200_OK)


class SsoInitiateAPIView(APIView):
    serializer_class = SsoInitiateRequestSerializer
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SsoInitiateRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        domain = serializer.validated_data.get('domain', '').strip().lower()
        org_id = serializer.validated_data.get('organization_id')
        redirect_uri = serializer.validated_data.get('redirect_uri', '')

        # Lookup enabled IdP
        idp_config = None
        if domain:
            for config in IdentityProviderConfig.objects.filter(is_enabled=True):
                if domain in [d.lower() for d in (config.allowed_domains or [])]:
                    idp_config = config
                    break

        if not idp_config and org_id:
            idp_config = IdentityProviderConfig.objects.filter(organization_id=org_id, is_enabled=True).first()

        if not idp_config:
            # If nothing enabled, return 404 with helpful message
            return Response({
                'error': 'SSO_NOT_CONFIGURED',
                'detail': f"Không tìm thấy cấu hình SSO nào đang hoạt động cho domain '{domain}'."
            }, status=status.HTTP_404_NOT_FOUND)

        session, challenge = create_sso_session(idp_config.organization, redirect_uri)

        # Build authorization URL
        params = {
            'response_type': 'code',
            'client_id': idp_config.client_id or 'munashi-client',
            'redirect_uri': redirect_uri or 'http://localhost:5173/sso/callback',
            'scope': 'openid email profile',
            'state': session.state,
            'nonce': session.nonce,
            'code_challenge': challenge,
            'code_challenge_method': 'S256',
        }
        auth_url = f"{idp_config.sso_login_url}?{urlencode(params)}"

        return Response({
            'authorization_url': auth_url,
            'state': session.state,
            'nonce': session.nonce,
            'organization_id': idp_config.organization_id,
            'organization_name': idp_config.organization.name,
        }, status=status.HTTP_200_OK)


class SsoCallbackAPIView(APIView):
    serializer_class = SsoCallbackRequestSerializer
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SsoCallbackRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        state = serializer.validated_data['state']
        code = serializer.validated_data.get('code')
        code_verifier = serializer.validated_data.get('code_verifier')
        mock_claims = serializer.validated_data.get('mock_claims')

        session = SsoSession.objects.filter(state=state).first()
        if not session:
            return Response({'error': 'INVALID_STATE', 'detail': 'Invalid or expired SSO state parameter.'},
                            status=status.HTTP_400_BAD_REQUEST)

        if session.is_used:
            return Response({'error': 'SESSION_ALREADY_USED', 'detail': 'SSO session has already been redeemed.'},
                            status=status.HTTP_400_BAD_REQUEST)

        if session.expires_at < timezone.now():
            return Response({'error': 'SESSION_EXPIRED', 'detail': 'SSO session has expired.'},
                            status=status.HTTP_400_BAD_REQUEST)

        # Verify PKCE if client sent code_verifier
        if code_verifier and session.code_verifier:
            # We already generated the challenge in session creation
            # Just verify the verifier matches session.code_verifier or challenge
            if code_verifier != session.code_verifier:
                return Response({'error': 'INVALID_PKCE', 'detail': 'PKCE code verifier does not match.'},
                                status=status.HTTP_400_BAD_REQUEST)

        org = session.organization
        idp_config = getattr(org, 'idp_config', None)
        if not idp_config or not idp_config.is_enabled:
            return Response({'error': 'IDP_DISABLED', 'detail': 'Identity Provider is disabled.'},
                            status=status.HTTP_403_FORBIDDEN)

        # Prepare claims from mock_claims or simulated OIDC code exchange
        claims = mock_claims or {
            'iss': idp_config.entity_id,
            'sub': f"sso-user-{state[:8]}",
            'email': f"sso.analyst@{idp_config.allowed_domains[0] if idp_config.allowed_domains else 'munashi.org'}",
            'name': 'SSO Enterprise Analyst',
            'nonce': session.nonce,
            'exp': time.time() + 3600,
        }

        # Validate token claims (expiration, nonce, issuer, domain whitelist)
        valid, error_msg = validate_sso_claims(claims, idp_config, expected_nonce=session.nonce)
        if not valid:
            return Response({'error': 'CLAIM_VALIDATION_FAILED', 'detail': error_msg},
                            status=status.HTTP_400_BAD_REQUEST)

        # Provision or link user via JIT
        auth_data = provision_sso_user(org, claims, idp_config)

        # Mark session used
        session.is_used = True
        session.save(update_fields=['is_used'])

        return Response({
            'message': 'Đăng nhập SSO thành công!',
            'token': auth_data['access_token'],
            'refreshToken': auth_data['refresh_token'],
            'user': auth_data['user'],
        }, status=status.HTTP_200_OK)

