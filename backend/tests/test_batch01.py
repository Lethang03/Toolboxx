from copy import deepcopy
from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.authentication.models import User, PasswordResetToken, ApiToken
from apps.organizations.models import Organization, OrganizationMember
from apps.projects.models import Project, ProjectCollaborator, FormAsset, FormAssetVersion


class ApiCase(APITestCase):
    def user(self, email, password='StrongPass123!', **kwargs):
        return User.objects.create_user(email=email, password=password, full_name=email.split('@')[0], **kwargs)

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(user).access_token}')


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class AuthenticationSecurityTests(ApiCase):
    def test_forgot_password_is_generic_and_issues_hashed_token(self):
        user = self.user('reset@example.com')
        response = self.client.post('/api/v1/auth/forgot-password/', {'email': user.email}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertNotIn(user.email, str(response.data))
        record = PasswordResetToken.objects.get(user=user)
        self.assertEqual(len(record.token_hash), 64)
        self.assertNotIn(record.token_hash, mail.outbox[0].body)

    def test_unknown_forgot_password_has_same_response_shape(self):
        known = self.client.post('/api/v1/auth/forgot-password/', {'email': 'nobody@example.com'}, format='json')
        self.assertEqual(known.status_code, 200)
        self.assertIn('message', known.data)

    def test_reset_token_is_one_time(self):
        user = self.user('one-time@example.com')
        raw, _ = PasswordResetToken.issue(user)
        first = self.client.post('/api/v1/auth/reset-password/', {'token': raw, 'password': 'NewStrongPass123!'}, format='json')
        replay = self.client.post('/api/v1/auth/reset-password/', {'token': raw, 'password': 'AnotherStrong123!'}, format='json')
        self.assertEqual(first.status_code, 200)
        self.assertEqual(replay.status_code, 400)
        user.refresh_from_db()
        self.assertTrue(user.check_password('NewStrongPass123!'))

    def test_expired_reset_token_is_rejected(self):
        user = self.user('expired@example.com')
        raw, record = PasswordResetToken.issue(user)
        record.expires_at = timezone.now() - timezone.timedelta(seconds=1)
        record.save(update_fields=['expires_at'])
        response = self.client.post('/api/v1/auth/reset-password/', {'token': raw, 'password': 'NewStrongPass123!'}, format='json')
        self.assertEqual(response.status_code, 400)

    def test_mfa_user_does_not_receive_full_session_with_password_only(self):
        user = self.user('mfa@example.com', is_mfa_enabled=True, mfa_secret='JBSWY3DPEHPK3PXP')
        response = self.client.post('/api/v1/auth/login/', {'email': user.email, 'password': 'StrongPass123!'}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['mfa_required'])
        self.assertNotIn('refresh', response.data)

    def test_inactive_user_cannot_login(self):
        user = self.user('inactive@example.com', is_active=False)
        response = self.client.post('/api/v1/auth/login/', {'email': user.email, 'password': 'StrongPass123!'}, format='json')
        self.assertEqual(response.status_code, 403)

    def test_api_token_cannot_be_revoked_by_another_user(self):
        owner, other = self.user('token-owner@example.com'), self.user('other@example.com')
        token = ApiToken.objects.create(user=owner, name='owned', token_hash='a' * 64, token_prefix='msh_tok_test')
        self.authenticate(other)
        response = self.client.delete(f'/api/v1/auth/tokens/{token.id}/')
        self.assertEqual(response.status_code, 404)
        self.assertTrue(ApiToken.objects.filter(pk=token.pk).exists())


class TenantIsolationTests(ApiCase):
    def setUp(self):
        self.owner_a = self.user('owner-a@example.com')
        self.owner_b = self.user('owner-b@example.com')
        self.org_a = Organization.objects.create(name='A', owner=self.owner_a)
        self.org_b = Organization.objects.create(name='B', owner=self.owner_b)
        OrganizationMember.objects.create(organization=self.org_a, user=self.owner_a, role='owner')
        OrganizationMember.objects.create(organization=self.org_b, user=self.owner_b, role='owner')
        self.project_b = Project.objects.create(title='Private B', organization=self.org_b, owner=self.owner_b)
        FormAsset.objects.create(project=self.project_b, title='B Form', schema_data={'questions': [], 'pages': []})

    def test_cross_tenant_project_read_is_denied(self):
        self.authenticate(self.owner_a)
        response = self.client.get(f'/api/v1/projects/{self.project_b.id}/')
        self.assertEqual(response.status_code, 403)

    def test_cross_tenant_form_edit_is_denied(self):
        self.authenticate(self.owner_a)
        response = self.client.put(f'/api/v1/projects/{self.project_b.id}/form/', {'questions': [], 'pages': []}, format='json')
        self.assertEqual(response.status_code, 403)

    def test_org_member_cannot_create_project_in_unrelated_org(self):
        self.authenticate(self.owner_a)
        response = self.client.post('/api/v1/projects/', {'title': 'No escape', 'organizationId': self.org_b.id}, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertNotEqual(response.data['organizationId'], self.org_b.id)

    def test_viewer_can_read_but_not_edit(self):
        viewer = self.user('viewer@example.com')
        ProjectCollaborator.objects.create(project=self.project_b, user=viewer, role='viewer')
        self.authenticate(viewer)
        self.assertEqual(self.client.get(f'/api/v1/projects/{self.project_b.id}/').status_code, 200)
        self.assertEqual(self.client.put(f'/api/v1/projects/{self.project_b.id}/', {'title': 'Changed'}, format='json').status_code, 403)

    def test_non_owner_cannot_transfer_ownership(self):
        editor = self.user('editor@example.com')
        ProjectCollaborator.objects.create(project=self.project_b, user=editor, role='admin')
        self.authenticate(editor)
        response = self.client.post(f'/api/v1/projects/{self.project_b.id}/ownership/', {'newOwnerId': editor.id}, format='json')
        self.assertEqual(response.status_code, 403)


class FormVersioningTests(ApiCase):
    def setUp(self):
        self.owner = self.user('form-owner@example.com')
        self.org = Organization.objects.create(name='Forms', owner=self.owner)
        OrganizationMember.objects.create(organization=self.org, user=self.owner, role='owner')
        self.project = Project.objects.create(title='Versioned', organization=self.org, owner=self.owner)
        self.form = FormAsset.objects.create(project=self.project, title='Survey', schema_data={'questions': [{'name': 'age', 'type': 'integer'}], 'pages': []})
        self.authenticate(self.owner)

    def test_deployed_snapshot_is_immutable_when_draft_changes(self):
        response = self.client.post(f'/api/v1/projects/{self.project.id}/form/deploy/', {'versionTag': 'v1.0'}, format='json')
        self.assertEqual(response.status_code, 200)
        version = FormAssetVersion.objects.get(form_asset=self.form, version_tag='v1.0')
        snapshot = deepcopy(version.schema_snapshot)
        self.client.put(f'/api/v1/projects/{self.project.id}/form/', {'questions': [{'name': 'name', 'type': 'text'}], 'pages': []}, format='json')
        version.refresh_from_db()
        self.assertEqual(version.schema_snapshot, snapshot)
        self.assertEqual(len(version.schema_checksum), 64)

    def test_duplicate_version_tag_is_rejected(self):
        url = f'/api/v1/projects/{self.project.id}/form/deploy/'
        self.assertEqual(self.client.post(url, {'versionTag': 'v1.0'}, format='json').status_code, 200)
        self.assertEqual(self.client.post(url, {'versionTag': 'v1.0'}, format='json').status_code, 409)

    def test_version_history_is_available(self):
        self.client.post(f'/api/v1/projects/{self.project.id}/form/deploy/', {'versionTag': 'v1.0'}, format='json')
        response = self.client.get(f'/api/v1/projects/{self.project.id}/form/versions/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]['versionTag'], 'v1.0')
