from rest_framework import serializers
from .models import AuditEvent


class AuditEventSerializer(serializers.ModelSerializer):
    userId = serializers.CharField(source='user_id', read_only=True)
    userName = serializers.CharField(source='user_name', read_only=True)
    resourceType = serializers.CharField(source='resource_type', read_only=True)
    resourceId = serializers.CharField(source='resource_id', read_only=True)
    resourceName = serializers.CharField(source='resource_name', read_only=True)
    ipAddress = serializers.CharField(source='ip_address', read_only=True)
    changesDiff = serializers.JSONField(source='changes', read_only=True)

    class Meta:
        model = AuditEvent
        fields = [
            'id', 'userId', 'userName', 'action',
            'resourceType', 'resourceId', 'resourceName',
            'status', 'ipAddress', 'user_agent', 'timestamp', 'changesDiff'
        ]
        read_only_fields = fields
