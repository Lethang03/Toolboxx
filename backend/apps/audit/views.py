from django.db.models import Q
from rest_framework import generics, permissions
from .models import AuditEvent
from .serializers import AuditEventSerializer


class AuditEventListView(generics.ListAPIView):
    """List audit log events with multi-tenant filtering."""
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AuditEventSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_superuser:
            queryset = AuditEvent.objects.all()
        elif hasattr(user, 'organization_id') and user.organization_id:
            queryset = AuditEvent.objects.filter(
                Q(organization_id=user.organization_id) | Q(user=user)
            )
        else:
            queryset = AuditEvent.objects.filter(user=user)

        queryset = queryset.order_by('-timestamp')

        action = self.request.query_params.get('action')
        resource_type = self.request.query_params.get('resource_type')
        search = self.request.query_params.get('search')
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')

        if action and action != 'all' and action != 'ALL':
            queryset = queryset.filter(action=action)
        if resource_type:
            queryset = queryset.filter(resource_type=resource_type)
        if search:
            queryset = queryset.filter(
                Q(user_name__icontains=search) |
                Q(resource_name__icontains=search) |
                Q(resource_id__icontains=search)
            )
        if date_from:
            queryset = queryset.filter(timestamp__gte=date_from)
        if date_to:
            queryset = queryset.filter(timestamp__lte=date_to)

        return queryset[:200]
