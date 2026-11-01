from django.urls import path
from .views import (
    OrganizationIdpConfigAPIView,
    SsoInitiateAPIView,
    SsoCallbackAPIView,
)

urlpatterns = [
    path('organizations/<str:org_id>/sso/', OrganizationIdpConfigAPIView.as_view(), name='org-sso-config'),
    path('sso/initiate/', SsoInitiateAPIView.as_view(), name='sso-initiate'),
    path('sso/callback/', SsoCallbackAPIView.as_view(), name='sso-callback'),
]

