from rest_framework import serializers
from .models import IdentityProviderConfig, SsoSession


class IdentityProviderConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = IdentityProviderConfig
        fields = [
            'id',
            'organization_id',
            'name',
            'protocol',
            'entity_id',
            'sso_login_url',
            'x509_cert',
            'client_id',
            'client_secret',
            'allowed_domains',
            'default_role',
            'is_enabled',
            'jit_provisioning_enabled',
            'created_at',
            'updated_at',
        ]
        extra_kwargs = {
            'client_secret': {'write_only': True, 'required': False},
        }


class SsoInitiateRequestSerializer(serializers.Serializer):
    domain = serializers.CharField(required=False, allow_blank=True)
    organization_id = serializers.CharField(required=False, allow_blank=True)
    redirect_uri = serializers.CharField(required=False, default='')


class SsoCallbackRequestSerializer(serializers.Serializer):
    state = serializers.CharField(required=True)
    code = serializers.CharField(required=False, allow_blank=True)
    id_token = serializers.CharField(required=False, allow_blank=True)
    code_verifier = serializers.CharField(required=False, allow_blank=True)
    # Direct mock claims for testing / simulation
    mock_claims = serializers.DictField(required=False)

