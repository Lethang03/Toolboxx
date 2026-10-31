from rest_framework import generics, permissions
from .models import AuditEvent
from .serializers import AuditEventSerializer

class AuditEventListView(generics.ListAPIView):
    """List audit log events with filtering."""
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AuditEventSerializer

    def get_queryset(self):
        queryset = AuditEvent.objects.all() if self.request.user.is_superuser else AuditEvent.objects.filter(user=self.request.user)
        queryset = queryset.order_by('-timestamp')
        action = self.request.query_params.get('action')
        resource_type = self.request.query_params.get('resource_type')
        if action and action != 'ALL':
            queryset = queryset.filter(action=action)
        if resource_type:
            queryset = queryset.filter(resource_type=resource_type)
        return queryset[:100]

