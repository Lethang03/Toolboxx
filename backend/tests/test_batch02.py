import tempfile
import uuid
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from apps.authentication.models import User
from apps.organizations.models import Organization, OrganizationMember
from apps.projects.models import Project, FormAsset, FormAssetVersion
from apps.submissions.models import Submission, SubmissionAttachment, SubmissionRevision


class SubmissionApiTests(APITestCase):
    def setUp(self):
        self.media = tempfile.TemporaryDirectory()
        self.override = override_settings(MEDIA_ROOT=self.media.name, SUBMISSION_MAX_FILE_SIZE=1024)
        self.override.enable()
        self.owner = User.objects.create_user(email='submit@example.com', password='StrongPass123!')
        self.outsider = User.objects.create_user(email='outside@example.com', password='StrongPass123!')
        self.org = Organization.objects.create(name='Submission Org', owner=self.owner)
        OrganizationMember.objects.create(organization=self.org, user=self.owner, role='owner')
        self.project = Project.objects.create(title='Field', organization=self.org, owner=self.owner, status='deployed')
        schema = {'questions': [
            {'name': 'household', 'type': 'text', 'required': True},
            {'name': 'age', 'type': 'integer'},
            {'name': 'members', 'type': 'repeat', 'required': True},
            {'name': 'gps', 'type': 'gps'},
            {'name': 'photo', 'type': 'image'},
        ], 'pages': []}
        self.form = FormAsset.objects.create(project=self.project, title='Field form', schema_data=schema,
                                             is_deployed=True, deployed_version='v1.0')
        self.version = FormAssetVersion.objects.create(form_asset=self.form, version_tag='v1.0',
                                                       schema_snapshot=schema, created_by=self.owner)
        self.authenticate(self.owner)

    def tearDown(self):
        self.override.disable()
        self.media.cleanup()

    def authenticate(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(user).access_token}')

    def payload(self, key=None):
        key = key or str(uuid.uuid4())
        return key, {
            'projectId': self.project.id, 'formId': self.form.id, 'formVersion': 'v1.0',
            'submissionUuid': key, 'idempotencyKey': key,
            'data': {'household': 'Nguyen', 'age': 42,
                     'members': [{'name': 'A', 'age': 10}, {'name': 'B', 'age': 8}],
                     'gps': {'latitude': 10.75, 'longitude': 106.67, 'accuracy': 5}},
            'location': {'latitude': 10.75, 'longitude': 106.67, 'accuracy': 5},
        }

    def create(self, key=None):
        key, payload = self.payload(key)
        return self.client.post('/api/v1/submissions/', payload, format='json', HTTP_IDEMPOTENCY_KEY=key)

    def test_create_links_published_version_and_preserves_repeat_order(self):
        response = self.create()
        self.assertEqual(response.status_code, 201)
        row = Submission.objects.get(pk=response.data['id'])
        self.assertEqual(row.form_version, self.version)
        self.assertEqual([m['name'] for m in row.answers['members']], ['A', 'B'])
        self.assertEqual(row.location['longitude'], 106.67)
        self.assertEqual(row.revisions.count(), 1)

    def test_idempotent_retry_and_conflicting_payload(self):
        key = str(uuid.uuid4())
        first = self.create(key)
        retry = self.create(key)
        self.assertEqual(first.status_code, 201)
        self.assertEqual(retry.status_code, 200)
        self.assertEqual(first.data['id'], retry.data['id'])
        _, changed = self.payload(key)
        changed['data']['household'] = 'Different'
        conflict = self.client.post('/api/v1/submissions/', changed, format='json', HTTP_IDEMPOTENCY_KEY=key)
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(Submission.objects.count(), 1)

    def test_server_validation_rejects_required_type_unknown_and_invalid_gps(self):
        key, payload = self.payload()
        payload['data'] = {'age': 'not-number', 'members': 'bad', 'unknown': 1}
        payload['location'] = {'latitude': 1000, 'longitude': 0}
        response = self.client.post('/api/v1/submissions/', payload, format='json', HTTP_IDEMPOTENCY_KEY=key)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Submission.objects.count(), 0)

    def test_revision_optimistic_lock_and_history(self):
        created = self.create()
        url = f"/api/v1/submissions/{created.data['id']}/"
        updated_data = dict(created.data['data'])
        updated_data['household'] = 'Tran'
        updated = self.client.put(url, {'data': updated_data, 'expectedRevision': 1}, format='json')
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data['revisionNumber'], 2)
        stale = self.client.put(url, {'data': updated_data, 'expectedRevision': 1}, format='json')
        self.assertEqual(stale.status_code, 409)
        history = self.client.get(f"{url}revisions/")
        self.assertEqual([r['revisionNumber'] for r in history.data], [1, 2])
        self.assertEqual(SubmissionRevision.objects.count(), 2)

    def test_list_search_filter_validation_and_soft_delete(self):
        created = self.create()
        sub_id = created.data['id']
        validation = self.client.put(f'/api/v1/submissions/{sub_id}/validation/',
                                     {'status': 'approved'}, format='json')
        self.assertEqual(validation.status_code, 200)
        listing = self.client.get('/api/v1/submissions/', {'projectId': self.project.id,
                                                           'status': 'approved', 'search': 'Nguyen'})
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data['count'], 1)
        self.assertEqual(self.client.delete(f'/api/v1/submissions/{sub_id}/').status_code, 204)
        self.assertEqual(self.client.get(f'/api/v1/submissions/{sub_id}/').status_code, 404)
        self.assertEqual(Submission.objects.get(pk=sub_id).status, 'deleted')

    def test_cross_tenant_cannot_read_update_validate_or_download(self):
        created = self.create()
        sub_id = created.data['id']
        image = SimpleUploadedFile('proof.png', b'\x89PNG\r\n\x1a\n' + b'x' * 20, content_type='image/png')
        uploaded = self.client.post(f'/api/v1/submissions/{sub_id}/attachments/', {'file': image}, format='multipart')
        self.assertEqual(uploaded.status_code, 201)
        self.authenticate(self.outsider)
        self.assertEqual(self.client.get(f'/api/v1/submissions/{sub_id}/').status_code, 404)
        self.assertEqual(self.client.put(f'/api/v1/submissions/{sub_id}/',
                                         {'data': {}, 'expectedRevision': 1}, format='json').status_code, 403)
        self.assertEqual(self.client.put(f'/api/v1/submissions/{sub_id}/validation/',
                                         {'status': 'approved'}, format='json').status_code, 403)
        self.assertEqual(self.client.get(
            f"/api/v1/submissions/attachments/{uploaded.data['id']}/download/").status_code, 403)

    def test_media_upload_download_duplicate_and_validation(self):
        created = self.create()
        url = f"/api/v1/submissions/{created.data['id']}/attachments/"
        image_bytes = b'\x89PNG\r\n\x1a\n' + b'x' * 20
        first = self.client.post(url, {'file': SimpleUploadedFile('photo.png', image_bytes,
                                                                  content_type='image/png'),
                                       'questionName': 'photo'}, format='multipart')
        self.assertEqual(first.status_code, 201)
        self.assertTrue(SubmissionAttachment.objects.get(pk=first.data['id']).file.storage.exists(
            SubmissionAttachment.objects.get(pk=first.data['id']).file.name))
        duplicate = self.client.post(url, {'file': SimpleUploadedFile('again.png', image_bytes,
                                                                      content_type='image/png'),
                                           'questionName': 'photo'}, format='multipart')
        self.assertEqual(duplicate.status_code, 200)
        self.assertEqual(SubmissionAttachment.objects.count(), 1)
        download = self.client.get(f"/api/v1/submissions/attachments/{first.data['id']}/download/")
        self.assertEqual(download.status_code, 200)
        self.assertEqual(b''.join(download.streaming_content), image_bytes)
        malformed = self.client.post(url, {'file': SimpleUploadedFile('evil.png', b'not-an-image',
                                                                      content_type='image/png'),
                                           'questionName': 'photo'}, format='multipart')
        self.assertEqual(malformed.status_code, 400)
        oversized = self.client.post(url, {'file': SimpleUploadedFile('big.png', b'\x89PNG\r\n\x1a\n' + b'x' * 2000,
                                                                      content_type='image/png'),
                                           'questionName': 'photo'}, format='multipart')
        self.assertEqual(oversized.status_code, 413)
        # Do not call FileResponse.close() inside TestCase's atomic transaction:
        # request_finished closes PostgreSQL's physical connection and prevents
        # the following test from reusing the transaction-managed wrapper.

    def test_unpublished_or_wrong_version_is_rejected(self):
        key, payload = self.payload()
        payload['formVersion'] = 'v9.9'
        self.assertEqual(self.client.post('/api/v1/submissions/', payload, format='json',
                                          HTTP_IDEMPOTENCY_KEY=key).status_code, 404)
        self.form.is_deployed = False
        self.form.save(update_fields=['is_deployed'])
        key, payload = self.payload()
        self.assertEqual(self.client.post('/api/v1/submissions/', payload, format='json',
                                          HTTP_IDEMPOTENCY_KEY=key).status_code, 409)
