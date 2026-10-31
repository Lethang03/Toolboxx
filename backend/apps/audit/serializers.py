from rest_framework import serializers
from .models import AuditEvent

class AuditEventSerializer(serializers.ModelSerializer):
    userName = serializers.CharField(source='user_name', read_only=True)
    userId = serializers.CharField(source='user_id', read_only=True)
    resourceType = serializers.CharField(source='resource_type', read_only=True)
    resourceId = serializers.CharField(source='resource_id', read_only=True)
    resourceName = serializers.CharField(source='resource_name', read_only=True)
    ipAddress = serializers.CharField(source='ip_address', read_only=True)
    userAgent = serializers.CharField(source='user_agent', read_only=True)

    class Meta:
        model = AuditEvent
        fields = [
            'id', 'user_id', 'userId', 'user_name', 'userName',
            'action', 'resource_type', 'resourceType', 'resource_id', 'resourceId',
            'resource_name', 'resourceName', 'ip_address', 'ipAddress',
            'user_agent', 'userAgent', 'changes', 'timestamp'
        ]

