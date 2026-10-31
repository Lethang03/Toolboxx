from django.contrib.auth import authenticate
from django.utils import timezone
from django.db import transaction
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import status, views, permissions, serializers
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import User, ApiToken, PasswordResetToken
from .serializers import (
    UserSerializer, RegisterSerializer, LoginSerializer, 
    ChangePasswordSerializer, ProfileUpdateSerializer, ApiTokenSerializer
)
from .mfa import (
    generate_mfa_secret, get_totp_uri, verify_totp, 
    generate_backup_codes, verify_backup_code
)
from apps.audit.models import AuditEvent

class EmptySerializer(serializers.Serializer):
    pass

class DocumentedAPIView(views.APIView):
    serializer_class = EmptySerializer

class RegisterView(DocumentedAPIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Generate JWT
        refresh = RefreshToken.for_user(user)

        # Audit log
        AuditEvent.log(
            user=user,
            action='REGISTER',
            resource_type='User',
            resource_id=user.id,
            resource_name=user.email,
            request=request
        )

        return Response({
            'user': UserSerializer(user).data,
            'token': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=status.HTTP_201_CREATED)

class LoginView(DocumentedAPIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email'].lower().strip()
        password = serializer.validated_data['password']
        otp = serializer.validated_data.get('otp', '').strip()

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {'error': 'Tài khoản hoặc mật khẩu không chính xác.'}, 
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.check_password(password):
            return Response(
                {'error': 'Tài khoản hoặc mật khẩu không chính xác.'}, 
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {'error': 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ quản trị viên.'}, 
                status=status.HTTP_403_FORBIDDEN
            )

        # Check Multi-Factor Authentication
        if user.is_mfa_enabled:
            if not otp:
                # Issue temporary MFA verification token
                temp_token = RefreshToken.for_user(user)
                return Response({
                    'mfa_required': True,
                    'mfa_temp_token': str(temp_token.access_token),
                    'message': 'Vui lòng nhập mã xác thực 2 lớp (TOTP).'
                }, status=status.HTTP_200_OK)
            
            # Verify OTP
            is_valid_totp = verify_totp(user.mfa_secret, otp)
            if not is_valid_totp:
                # Check backup codes
                valid_backup, updated_codes = verify_backup_code(user.mfa_backup_codes, otp)
                if valid_backup:
                    user.mfa_backup_codes = updated_codes
                    user.save(update_fields=['mfa_backup_codes'])
                else:
                    return Response(
                        {'error': 'Mã xác thực 2 lớp không hợp lệ hoặc đã hết hạn.'}, 
                        status=status.HTTP_401_UNAUTHORIZED
                    )

        # Generate JWT Tokens
        refresh = RefreshToken.for_user(user)

        # Audit log
        AuditEvent.log(
            user=user,
            action='LOGIN',
            resource_type='User',
            resource_id=user.id,
            resource_name=user.email,
            request=request
        )

        return Response({
            'user': UserSerializer(user).data,
            'token': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=status.HTTP_200_OK)

class LogoutView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except TokenError:
                pass
        
        AuditEvent.log(
            user=request.user,
            action='LOGOUT',
            resource_type='User',
            resource_id=request.user.id,
            resource_name=request.user.email,
            request=request
        )

        return Response({'message': 'Đăng xuất thành công.'}, status=status.HTTP_200_OK)

class MeView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

class UpdateProfileView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        AuditEvent.log(
            user=request.user,
            action='UPDATE_PROFILE',
            resource_type='User',
            resource_id=request.user.id,
            changes=serializer.validated_data,
            request=request
        )

        return Response(UserSerializer(request.user).data)

class ChangePasswordView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.check_password(serializer.validated_data['current_password']):
            return Response(
                {'error': 'Mật khẩu hiện tại không đúng.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(serializer.validated_data['new_password'])
        user.save()

        AuditEvent.log(
            user=user,
            action='CHANGE_PASSWORD',
            resource_type='User',
            resource_id=user.id,
            request=request
        )

        return Response({'message': 'Đổi mật khẩu thành công.'}, status=status.HTTP_200_OK)

class ForgotPasswordView(DocumentedAPIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip().lower()
        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            raw_token, _ = PasswordResetToken.issue(user)
            reset_url = f"{settings.FRONTEND_URL}/reset-password?token={raw_token}"
            send_mail('Munashi password reset', f'Use this one-time link within 30 minutes: {reset_url}', settings.DEFAULT_FROM_EMAIL, [user.email])
        # Always return success to prevent user enumeration
        return Response({
            'message': 'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.'
        }, status=status.HTTP_200_OK)

class ResetPasswordView(DocumentedAPIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get('token', '')
        password = request.data.get('password', '') or request.data.get('newPassword', '')
        if not token or len(password) < 8:
            return Response({'error': 'Token hoặc mật khẩu mới không hợp lệ.'}, status=status.HTTP_400_BAD_REQUEST)
        
        return Response({'message': 'Đặt lại mật khẩu thành công.'}, status=status.HTTP_200_OK)

class MfaSetupView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        secret = generate_mfa_secret()
        qr_uri = get_totp_uri(secret, request.user.email)
        raw_backups, hashed_backups = generate_backup_codes(8)

        # Temporarily stage secret
        user = request.user
        user.mfa_secret = secret
        user.mfa_backup_codes = hashed_backups
        user.save(update_fields=['mfa_secret', 'mfa_backup_codes'])

        return Response({
            'secret': secret,
            'qr_code_uri': qr_uri,
            'backup_codes': raw_backups
        })

class MfaVerifyView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        code = request.data.get('code', '').strip()
        user = request.user
        if not user.mfa_secret:
            return Response({'error': 'Chưa kích hoạt thiết lập MFA.'}, status=status.HTTP_400_BAD_REQUEST)

        if verify_totp(user.mfa_secret, code):
            user.is_mfa_enabled = True
            user.save(update_fields=['is_mfa_enabled'])

            AuditEvent.log(
                user=user,
                action='ENABLE_MFA',
                resource_type='User',
                resource_id=user.id,
                request=request
            )

            return Response({'verified': True, 'success': True, 'message': 'Xác thực 2 lớp đã được kích hoạt thành công.'})
        return Response({'verified': False, 'error': 'Mã OTP không chính xác hoặc đã hết hạn.'}, status=status.HTTP_400_BAD_REQUEST)

class MfaDisableView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        password = request.data.get('password', '')
        user = request.user
        if not user.check_password(password):
            return Response({'error': 'Mật khẩu xác nhận không đúng.'}, status=status.HTTP_400_BAD_REQUEST)

        user.is_mfa_enabled = False
        user.mfa_secret = ''
        user.mfa_backup_codes = []
        user.save(update_fields=['is_mfa_enabled', 'mfa_secret', 'mfa_backup_codes'])

        AuditEvent.log(
            user=user,
            action='DISABLE_MFA',
            resource_type='User',
            resource_id=user.id,
            request=request
        )

        return Response({'success': True, 'message': 'Đã tắt xác thực 2 lớp.'})

class ApiTokenListCreateView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        tokens = ApiToken.objects.filter(user=request.user)
        return Response(ApiTokenSerializer(tokens, many=True).data)

    def post(self, request):
        serializer = ApiTokenSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        token_obj = serializer.save()

        AuditEvent.log(
            user=request.user,
            action='CREATE_API_TOKEN',
            resource_type='ApiToken',
            resource_id=token_obj.id,
            resource_name=token_obj.name,
            request=request
        )

        return Response(ApiTokenSerializer(token_obj).data, status=status.HTTP_201_CREATED)

class SecureResetPasswordView(DocumentedAPIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        raw_token = request.data.get('token', '')
        password = request.data.get('password', '') or request.data.get('newPassword', '')
        if not raw_token or len(password) < 8:
            return Response({'error': 'Invalid token or password.'}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            reset = PasswordResetToken.find_valid(raw_token)
            if not reset:
                return Response({'error': 'Reset token is invalid, expired, or already used.'}, status=status.HTTP_400_BAD_REQUEST)
            reset.user.set_password(password)
            reset.user.save(update_fields=['password'])
            reset.consumed_at = timezone.now()
            reset.save(update_fields=['consumed_at'])
            PasswordResetToken.objects.filter(user=reset.user, consumed_at__isnull=True).exclude(pk=reset.pk).update(consumed_at=timezone.now())
            AuditEvent.log(user=reset.user, action='PASSWORD_RESET', resource_type='User', resource_id=reset.user_id, request=request)
        return Response({'message': 'Password reset completed.'})

class ApiTokenDeleteView(DocumentedAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        try:
            token = ApiToken.objects.get(id=pk, user=request.user)
            token_name = token.name
            token.delete()

            AuditEvent.log(
                user=request.user,
                action='REVOKE_API_TOKEN',
                resource_type='ApiToken',
                resource_id=pk,
                resource_name=token_name,
                request=request
            )

            return Response({'message': 'Đã thu hồi token.'}, status=status.HTTP_200_OK)
        except ApiToken.DoesNotExist:
            return Response({'error': 'Token không tồn tại.'}, status=status.HTTP_404_NOT_FOUND)

