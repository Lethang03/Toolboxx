from django.urls import path
from .views import (
    ProjectWebhookListCreateView,
    WebhookDetailView,
    WebhookTestView,
    ProjectWebhookDeliveryListView,
    WebhookDeliveryRetryView
)

urlpatterns = [
    path('projects/<str:project_id>/webhooks/', ProjectWebhookListCreateView.as_view(), name='project_webhooks_list_create'),
    path('projects/<str:project_id>/webhooks/deliveries/', ProjectWebhookDeliveryListView.as_view(), name='project_webhooks_deliveries_list'),
    path('webhooks/deliveries/', ProjectWebhookDeliveryListView.as_view(), name='webhooks_deliveries_all'),
    path('webhooks/<str:pk>/', WebhookDetailView.as_view(), name='webhook_detail'),
    path('webhooks/<str:pk>/test/', WebhookTestView.as_view(), name='webhook_test'),
    path('webhooks/deliveries/<str:pk>/retry/', WebhookDeliveryRetryView.as_view(), name='webhook_delivery_retry'),
]

