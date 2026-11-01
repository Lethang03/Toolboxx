import uuid
from django.shortcuts import get_object_or_404
from django.utils import timezone as dj_timezone
from rest_framework import views, generics, status, permissions
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from apps.projects.models import Project
from apps.projects.permissions import require_project_access
from apps.audit.models import AuditEvent
from .models import Webhook, WebhookDelivery
from .serializers import WebhookSerializer, WebhookDeliverySerializer
from .dispatcher import execute_delivery


class ProjectWebhookListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: WebhookSerializer(many=True)})
    def get(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'read')

        webhooks = Webhook.objects.filter(project=project)
        serializer = WebhookSerializer(webhooks, many=True)
        return Response(serializer.data)

    @extend_schema(request=WebhookSerializer, responses={201: WebhookSerializer})
    def post(self, request, project_id):
        project = get_object_or_404(Project, pk=project_id, is_trashed=False)
        require_project_access(request.user, project, 'edit')

        serializer = WebhookSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        webhook = serializer.save(
            project=project,
            organization=project.organization
        )

        AuditEvent.log(
            action='CREATE_WEBHOOK',
            resource_type='Webhook',
            resource_id=webhook.id,
            resource_name=webhook.name,
            changes={'targetUrl': webhook.target_url, 'events': webhook.events},
            user=request.user,
            request=request
        )

        return Response(WebhookSerializer(webhook).data, status=status.HTTP_201_CREATED)


class WebhookDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: WebhookSerializer})
    def get(self, request, pk):
        webhook = get_object_or_404(Webhook.objects.select_related('project'), pk=pk)
        require_project_access(request.user, webhook.project, 'read')
        return Response(WebhookSerializer(webhook).data)

    @extend_schema(request=WebhookSerializer, responses={200: WebhookSerializer})
    def patch(self, request, pk):
        webhook = get_object_or_404(Webhook.objects.select_related('project'), pk=pk)
        require_project_access(request.user, webhook.project, 'edit')

        serializer = WebhookSerializer(webhook, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()

        AuditEvent.log(
            action='UPDATE_WEBHOOK',
            resource_type='Webhook',
            resource_id=webhook.id,
            resource_name=webhook.name,
            changes=request.data,
            user=request.user,
            request=request
        )

        return Response(WebhookSerializer(updated).data)

    @extend_schema(responses={204: None})
    def delete(self, request, pk):
        webhook = get_object_or_404(Webhook.objects.select_related('project'), pk=pk)
        require_project_access(request.user, webhook.project, 'edit')

        wh_name = webhook.name
        wh_id = webhook.id
        webhook.delete()

        AuditEvent.log(
            action='DELETE_WEBHOOK',
            resource_type='Webhook',
            resource_id=wh_id,
            resource_name=wh_name,
            user=request.user,
            request=request
        )

        return Response(status=status.HTTP_204_NO_CONTENT)


class WebhookTestView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = WebhookDeliverySerializer

    @extend_schema(responses={200: WebhookDeliverySerializer})
    def post(self, request, pk):
        webhook = get_object_or_404(Webhook.objects.select_related('project'), pk=pk)
        require_project_access(request.user, webhook.project, 'edit')

        test_payload = {
            'id': f"test-{uuid.uuid4().hex[:8]}",
            'event': 'submission.created',
            'createdAt': dj_timezone.now().isoformat(),
            'projectId': str(webhook.project_id),
            'organizationId': str(webhook.organization_id),
            'submissionUuid': 'test-simulated-uuid-for-webhook-verification',
            'data': {
                'household_head': 'Dữ liệu Kiểm thử Webhook',
                'surveyor_name': getattr(request.user, 'full_name', 'Hệ thống'),
                '_test': True,
            }
        }

        delivery = WebhookDelivery.objects.create(
            webhook=webhook,
            project=webhook.project,
            submission_uuid='test-simulated-uuid',
            event_type='submission.created',
            event_id=test_payload['id'],
            payload=test_payload,
            status='pending',
            max_retries=1
        )

        delivery = execute_delivery(delivery.id)
        return Response(WebhookDeliverySerializer(delivery).data)


class ProjectWebhookDeliveryListView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: WebhookDeliverySerializer(many=True)})
    def get(self, request, project_id=None):
        if project_id:
            project = get_object_or_404(Project, pk=project_id, is_trashed=False)
            require_project_access(request.user, project, 'read')
            deliveries = WebhookDelivery.objects.filter(project=project)
        else:
            deliveries = WebhookDelivery.objects.filter(project__organization_id=request.user.organization_id)

        deliveries = deliveries.order_by('-created_at')[:100]
        return Response(WebhookDeliverySerializer(deliveries, many=True).data)


class WebhookDeliveryRetryView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = WebhookDeliverySerializer

    @extend_schema(responses={200: WebhookDeliverySerializer})
    def post(self, request, pk):
        delivery = get_object_or_404(WebhookDelivery.objects.select_related('project', 'webhook'), pk=pk)
        require_project_access(request.user, delivery.project, 'edit')

        delivery = execute_delivery(delivery.id)
        return Response(WebhookDeliverySerializer(delivery).data)
