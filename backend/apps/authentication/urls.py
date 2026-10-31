from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, LogoutView, MeView, UpdateProfileView,
    ChangePasswordView, ForgotPasswordView, ResetPasswordView,
    MfaSetupView, MfaVerifyView, MfaDisableView,
    ApiTokenListCreateView, ApiTokenDeleteView, SecureResetPasswordView
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('profile/', UpdateProfileView.as_view(), name='auth-profile'),
    path('change-password/', ChangePasswordView.as_view(), name='auth-change-password'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='auth-forgot-password'),
    path('reset-password/', SecureResetPasswordView.as_view(), name='auth-reset-password'),
    path('mfa/setup/', MfaSetupView.as_view(), name='auth-mfa-setup'),
    path('mfa/verify/', MfaVerifyView.as_view(), name='auth-mfa-verify'),
    path('mfa/disable/', MfaDisableView.as_view(), name='auth-mfa-disable'),
    path('tokens/', ApiTokenListCreateView.as_view(), name='auth-tokens-list-create'),
    path('tokens/<str:pk>/', ApiTokenDeleteView.as_view(), name='auth-token-delete'),
]

