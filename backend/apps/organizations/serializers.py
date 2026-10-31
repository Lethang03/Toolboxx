from rest_framework import serializers
from .models import Organization, OrganizationMember, OrganizationInvitation
from apps.authentication.models import User

class OrganizationSerializer(serializers.ModelSerializer):
  membersCount = serializers.SerializerMethodField()
  projectsCount = serializers.SerializerMethodField()
  createdAt = serializers.DateTimeField(source='created_at', read_only=True)
  ownerId = serializers.CharField(source='owner_id', read_only=True)

  class Meta:
    model = Organization
    fields = [
        'id',
        'name',
        'description',
        'membersCount',
        'projectsCount',
        'plan',
        'billing_cycle',
        'quota_alert_threshold',
        'settings',
        'owner_id',
        'ownerId',
        'created_at',
        'createdAt',
    ]
    read_only_fields = ['id', 'owner_id', 'ownerId', 'created_at']

  def get_membersCount(self, obj):
    return obj.members.count()

  def get_projectsCount(self, obj):
    # If projects model exists later, link here; default 0
    return getattr(obj, 'projects_count', 0)

  def create(self, validated_data):
    owner = self.context['request'].user
    org = Organization.objects.create(owner=owner, **validated_data)
    # Automatically add owner as OrganizationMember with role 'owner'
    OrganizationMember.objects.create(
        organization=org, user=owner, role='owner'
    )
    return org


class OrganizationMemberSerializer(serializers.ModelSerializer):
  userId = serializers.CharField(source='user_id', read_only=True)
  email = serializers.EmailField(source='user.email', read_only=True)
  fullName = serializers.CharField(source='user.full_name', read_only=True)
  joinedAt = serializers.DateTimeField(source='joined_at', read_only=True)

  class Meta:
    model = OrganizationMember
    fields = [
        'id',
        'organization_id',
        'user_id',
        'userId',
        'email',
        'fullName',
        'role',
        'joined_at',
        'joinedAt',
    ]
    read_only_fields = ['id', 'organization_id', 'user_id', 'joined_at']


class OrganizationInvitationSerializer(serializers.ModelSerializer):
  organizationName = serializers.CharField(
      source='organization.name', read_only=True
  )
  invitedByName = serializers.CharField(
      source='invited_by.full_name', read_only=True
  )
  inviteLink = serializers.SerializerMethodField()

  class Meta:
    model = OrganizationInvitation
    fields = [
        'id',
        'organization_id',
        'organizationName',
        'email',
        'role',
        'token',
        'inviteLink',
        'invited_by',
        'invitedByName',
        'status',
        'expires_at',
        'created_at',
    ]
    read_only_fields = ['id', 'token', 'status', 'created_at']

  def get_inviteLink(self, obj):
    return f'http://127.0.0.1:5173/register?invite_token={obj.token}'

