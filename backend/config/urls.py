"""
Munashi Toolbox URL Configuration.
"""

from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView

urlpatterns = [
    path('admin/', admin.site.urls),

    # OpenAPI 3 Documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # API v1 Endpoints
    path('api/v1/health/', include('apps.core.urls')),
    path('api/v1/auth/', include('apps.authentication.urls')),
    path('api/v1/organizations/', include('apps.organizations.urls')),
    path('api/v1/projects/', include('apps.projects.urls')),
    path('api/v1/submissions/', include('apps.submissions.urls')),
    path('api/v1/openrosa/', include('apps.openrosa.urls')),
    path('api/v1/', include('apps.data_attachments.urls')),
    path('api/v1/', include('apps.audit.urls')),
    path('api/v1/', include('apps.webhooks.urls')),
    path('api/v1/', include('apps.jobs.urls')),
    path('api/v1/', include('apps.ai.urls')),
    path('api/v1/', include('apps.billing.urls')),
    path('api/v1/', include('apps.sso.urls')),
]
