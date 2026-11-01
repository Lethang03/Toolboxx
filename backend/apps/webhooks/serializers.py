from rest_framework import serializers
from .models import Webhook, WebhookDelivery, WebhookAttempt
from .ssrf_guard import validate_webhook_url, SSRFValidationError


class WebhookSerializer(serializers.ModelSerializer):
    projectId = serializers.CharField(source='project_id', read_only=True)
    targetUrl = serializers.CharField(source='target_url')
    secretToken = serializers.CharField(source='secret_token', read_only=True)
    isActive = serializers.BooleanField(source='is_active', default=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = Webhook
        fields = [
            'id', 'projectId', 'name', 'targetUrl',
            'secretToken', 'isActive', 'events', 'createdAt'
        ]
        read_only_fields = ['id', 'projectId', 'secretToken', 'createdAt']

    def validate_targetUrl(self, value):
        try:
            return validate_webhook_url(value)
        except SSRFValidationError as e:
            raise serializers.ValidationError(str(e))


class WebhookDeliverySerializer(serializers.ModelSerializer):
    webhookId = serializers.CharField(source='webhook_id', read_only=True)
    submissionUuid = serializers.CharField(source='submission_uuid', read_only=True)
    eventType = serializers.CharField(source='event_type', read_only=True)
    responseCode = serializers.IntegerField(source='response_code', read_only=True)
    durationMs = serializers.IntegerField(source='duration_ms', read_only=True)
    deliveredAt = serializers.DateTimeField(source='delivered_at', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    retryCount = serializers.IntegerField(source='retry_count', read_only=True)
    attemptsCount = serializers.SerializerMethodField()

    class Meta:
        model = WebhookDelivery
        fields = [
            'id', 'webhookId', 'submissionUuid', 'eventType',
            'responseCode', 'status', 'deliveredAt', 'createdAt',
            'durationMs', 'error', 'retryCount', 'attemptsCount', 'payload', 'response_body'
        ]

    def get_attemptsCount(self, obj) -> int:
        return obj.attempts.count()
