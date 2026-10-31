from django.core.cache import cache
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.models import AuditEvent
from apps.authentication.models import User
from apps.authentication.mfa import generate_backup_codes
from apps.organizations.models import Organization, OrganizationInvitation, OrganizationMember
from apps.projects.models import OwnershipTransferRecord, Project


class Batch01BCase(APITestCase):
    password = 'StrongPass123!'

    def user(self, email, **kwargs):
        return User.objects.create_user(email=email, password=self.password,
                                        full_name=email.split('@')[0], **kwargs)

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(user).access_token}')


class SessionLifecycleTests(Batch01BCase):
    def setUp(self):
        cache.clear()
        self.account = self.user('session@example.com')

    def login(self):
        return self.client.post('/api/v1/auth/login/', {
            'email': self.account.email, 'password': self.password
        }, format='json')

    def test_cookie_refresh_rotation_csrf_and_logout_revocation(self):
        login = self.login()
        self.assertEqual(login.status_code, 200)
        self.assertNotIn('refresh', login.data)
        refresh_cookie = login.cookies['munashi_refresh']
        self.assertTrue(refresh_cookie['httponly'])
        old_refresh = refresh_cookie.value

        denied = self.client.post('/api/v1/auth/token/refresh/', {}, format='json')
        self.assertEqual(denied.status_code, 403)

        csrf = login.cookies['csrftoken'].value
        restored = self.client.post('/api/v1/auth/token/refresh/', {}, format='json', HTTP_X_CSRFTOKEN=csrf)
        self.assertEqual(restored.status_code, 200)
        self.assertIn('token', restored.data)
        self.assertNotIn('refresh', restored.data)
        self.assertNotEqual(restored.cookies['munashi_refresh'].value, old_refresh)

        self.client.cookies['munashi_refresh'] = old_refresh
        replay = self.client.post('/api/v1/auth/token/refresh/', {}, format='json', HTTP_X_CSRFTOKEN=csrf)
        self.assertEqual(replay.status_code, 401)

        self.client.cookies['munashi_refresh'] = restored.cookies['munashi_refresh'].value
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {restored.data['token']}")
        logout = self.client.post('/api/v1/auth/logout/', {}, format='json', HTTP_X_CSRFTOKEN=csrf)
        self.assertEqual(logout.status_code, 200)
        self.assertEqual(logout.cookies['munashi_refresh']['max-age'], 0)

    def test_mfa_password_step_never_issues_a_session(self):
        self.account.is_mfa_enabled = True
        self.account.mfa_secret = 'JBSWY3DPEHPK3PXP'
        self.account.save(update_fields=['is_mfa_enabled', 'mfa_secret'])
        response = self.login()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['mfa_required'])
        self.assertNotIn('token', response.data)
        self.assertNotIn('mfa_temp_token', response.data)
        self.assertNotIn('munashi_refresh', response.cookies)

    def test_mfa_backup_code_is_single_use(self):
        raw_codes, hashed_codes = generate_backup_codes(1)
        self.account.is_mfa_enabled = True
        self.account.mfa_secret = 'JBSWY3DPEHPK3PXP'
        self.account.mfa_backup_codes = hashed_codes
        self.account.save(update_fields=['is_mfa_enabled', 'mfa_secret', 'mfa_backup_codes'])
        payload = {'email': self.account.email, 'password': self.password, 'otp': raw_codes[0]}
        self.assertEqual(self.client.post('/api/v1/auth/login/', payload, format='json').status_code, 200)
        self.assertEqual(self.client.post('/api/v1/auth/login/', payload, format='json').status_code, 401)

    def test_repeated_bad_logins_are_rate_limited(self):
        cache.clear()
        statuses = [self.client.post('/api/v1/auth/login/', {
            'email': self.account.email, 'password': 'wrong-password'
        }, format='json').status_code for _ in range(11)]
        self.assertEqual(statuses[:10], [401] * 10)
        self.assertEqual(statuses[-1], 429)


class OrganizationRuleTests(Batch01BCase):
    def setUp(self):
        self.owner = self.user('owner@example.com')
        self.invitee = self.user('invitee@example.com')
        self.other = self.user('other@example.com')
        self.org = Organization.objects.create(name='Secure Org', owner=self.owner)
        self.owner_member = OrganizationMember.objects.create(
            organization=self.org, user=self.owner, role='owner'
        )
        self.authenticate(self.owner)

    def test_final_owner_cannot_be_demoted_or_removed(self):
        url = f'/api/v1/organizations/{self.org.id}/members/{self.owner_member.id}/'
        self.assertEqual(self.client.put(url, {'role': 'admin'}, format='json').status_code, 409)
        self.assertEqual(self.client.delete(url).status_code, 409)
        self.owner_member.refresh_from_db()
        self.assertEqual(self.owner_member.role, 'owner')

    def test_duplicate_wrong_account_cancelled_and_expired_invitations(self):
        url = f'/api/v1/organizations/{self.org.id}/members/invite/'
        first = self.client.post(url, {'email': self.invitee.email, 'role': 'member'}, format='json')
        self.assertEqual(first.status_code, 201)
        self.assertEqual(self.client.post(url, {'email': self.invitee.email}, format='json').status_code, 409)

        self.authenticate(self.other)
        wrong = self.client.post('/api/v1/organizations/invitations/accept/',
                                 {'token': first.data['token']}, format='json')
        self.assertEqual(wrong.status_code, 403)
        self.assertFalse(OrganizationMember.objects.filter(organization=self.org, user=self.other).exists())

        self.authenticate(self.owner)
        cancel_url = f"/api/v1/organizations/{self.org.id}/invitations/{first.data['id']}/"
        self.assertEqual(self.client.delete(cancel_url).status_code, 200)
        self.assertEqual(self.client.delete(cancel_url).status_code, 409)

        expired = OrganizationInvitation.objects.create(
            organization=self.org, email=self.invitee.email, role='member', token='expired-token',
            invited_by=self.owner, expires_at=timezone.now() - timezone.timedelta(seconds=1)
        )
        self.authenticate(self.invitee)
        response = self.client.post('/api/v1/organizations/invitations/accept/',
                                    {'token': expired.token}, format='json')
        self.assertEqual(response.status_code, 400)


class OwnershipTransactionTests(Batch01BCase):
    def setUp(self):
        self.owner = self.user('project-owner@example.com')
        self.member = self.user('project-member@example.com')
        self.outsider = self.user('outsider@example.com')
        self.org = Organization.objects.create(name='Projects', owner=self.owner)
        OrganizationMember.objects.create(organization=self.org, user=self.owner, role='owner')
        OrganizationMember.objects.create(organization=self.org, user=self.member, role='member')
        self.project = Project.objects.create(title='Atomic', organization=self.org, owner=self.owner)
        self.authenticate(self.owner)

    def test_transfer_is_atomic_audited_and_rejects_stale_owner(self):
        url = f'/api/v1/projects/{self.project.id}/ownership/'
        response = self.client.post(url, {
            'newOwnerId': self.member.id, 'expectedOwnerId': self.owner.id, 'reason': 'handover'
        }, format='json')
        self.assertEqual(response.status_code, 201)
        self.project.refresh_from_db()
        self.assertEqual(self.project.owner, self.member)
        self.assertEqual(OwnershipTransferRecord.objects.filter(project=self.project).count(), 1)
        self.assertTrue(AuditEvent.objects.filter(action='TRANSFER_PROJECT_OWNERSHIP',
                                                  resource_id=self.project.id).exists())

        stale = self.client.post(url, {
            'newOwnerId': self.owner.id, 'expectedOwnerId': self.owner.id
        }, format='json')
        self.assertEqual(stale.status_code, 403)
        self.assertEqual(OwnershipTransferRecord.objects.filter(project=self.project).count(), 1)

    def test_transfer_rejects_outsider_archived_and_trashed_projects(self):
        url = f'/api/v1/projects/{self.project.id}/ownership/'
        self.assertEqual(self.client.post(url, {'newOwnerId': self.outsider.id}, format='json').status_code, 400)
        self.project.status = 'archived'
        self.project.save(update_fields=['status'])
        self.assertEqual(self.client.post(url, {'newOwnerId': self.member.id}, format='json').status_code, 409)
        self.project.status = 'draft'
        self.project.is_trashed = True
        self.project.save(update_fields=['status', 'is_trashed'])
        self.assertEqual(self.client.post(url, {'newOwnerId': self.member.id}, format='json').status_code, 409)
