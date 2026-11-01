import secrets
import hashlib
from datetime import timedelta
from django.utils import timezone
from rest_framework import serializers
from .models import User, ApiToken

class UserSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source='full_name', read_only=True)
    avatarUrl = serializers.CharField(source='avatar_url', read_only=True)
    organizationId = serializers.SerializerMethodField()
    isMfaEnabled = serializers.BooleanField(source='is_mfa_enabled', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'fullName', 'role', 
            'phone', 'language', 'avatar_url', 'avatarUrl', 
            'organization_id', 'organizationId', 'is_mfa_enabled', 
            'isMfaEnabled', 'created_at', 'createdAt'
        ]
        read_only_fields = ['id', 'email', 'role', 'created_at']

    def get_organizationId(self, obj) -> str | None:
        membership = obj.org_memberships.order_by('joined_at').first()
        return membership.organization_id if membership else None

class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    fullName = serializers.CharField(required=False, allow_blank=True)
    full_name = serializers.CharField(required=False, allow_blank=True)
    role = serializers.CharField(required=False, default='researcher')

    def validate_email(self, value):
        cleaned = value.lower().strip()
        if User.objects.filter(email=cleaned).exists():
            raise serializers.ValidationError("Email này đã được sử dụng trên hệ thống.")
        return cleaned

    def create(self, validated_data):
        full_name = validated_data.get('fullName') or validated_data.get('full_name') or validated_data['email'].split('@')[0]
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=full_name,
            role=validated_data.get('role', 'researcher')
        )
        return user

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    otp = serializers.CharField(required=False, allow_blank=True)

class ChangePasswordSerializer(serializers.Serializer):
    currentPassword = serializers.CharField(write_only=True, required=False)
    current_password = serializers.CharField(write_only=True, required=False)
    newPassword = serializers.CharField(write_only=True, min_length=8, required=False)
    new_password = serializers.CharField(write_only=True, min_length=8, required=False)

    def validate(self, data):
        curr = data.get('currentPassword') or data.get('current_password')
        new = data.get('newPassword') or data.get('new_password')
        if not curr or not new:
            raise serializers.ValidationError("Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới.")
        return {'current_password': curr, 'new_password': new}

class ProfileUpdateSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source='full_name', required=False)
    
    class Meta:
        model = User
        fields = ['full_name', 'fullName', 'phone', 'language']

    def update(self, instance, validated_data):
        if 'full_name' in validated_data:
            instance.full_name = validated_data['full_name']
        if 'phone' in validated_data:
            instance.phone = validated_data['phone']
        if 'language' in validated_data:
            instance.language = validated_data['language']
        instance.save()
        return instance

class ApiTokenSerializer(serializers.ModelSerializer):
    token = serializers.CharField(read_only=True, required=False)
    tokenPrefix = serializers.CharField(source='token_prefix', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    lastUsedAt = serializers.DateTimeField(source='last_used_at', read_only=True)
    expiresAt = serializers.DateTimeField(source='expires_at', read_only=True)

    class Meta:
        model = ApiToken
        fields = [
            'id', 'name', 'token_prefix', 'tokenPrefix', 'token', 
            'expires_at', 'expiresAt', 'last_used_at', 'lastUsedAt', 
            'created_at', 'createdAt'
        ]
        read_only_fields = ['id', 'token_prefix', 'tokenPrefix', 'last_used_at', 'lastUsedAt', 'created_at', 'createdAt']

    def create(self, validated_data):
        user = self.context['request'].user
        raw_secret = secrets.token_urlsafe(32)
        raw_token = f"msh_tok_{raw_secret}"
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        token_prefix = raw_token[:14]

        # Expiry: 90 days default
        expires_at = timezone.now() + timedelta(days=90)

        api_token = ApiToken.objects.create(
            user=user,
            name=validated_data['name'],
            token_hash=token_hash,
            token_prefix=token_prefix,
            expires_at=expires_at
        )
        api_token.token = raw_token
        return api_token
