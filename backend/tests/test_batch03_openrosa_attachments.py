import os
import tempfile
import uuid
import base64
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.authentication.models import User
from apps.organizations.models import Organization, OrganizationMember
from apps.projects.models import Project, FormAsset, FormAssetVersion
from apps.submissions.models import Submission, SubmissionAttachment
from apps.data_attachments.models import DataAttachment, StaticMediaAttachment


class OpenRosaAndDataAttachmentsTests(APITestCase):
    def setUp(self):
        self.media = tempfile.TemporaryDirectory()
        self.override = override_settings(
            MEDIA_ROOT=self.media.name,
            SUBMISSION_MAX_FILE_SIZE=5 * 1024 * 1024
        )
        self.override.enable()

        self.owner = User.objects.create_user(email='lead@example.com', password='StrongPassword123!')
        self.outsider = User.objects.create_user(email='outsider@example.com', password='StrongPassword123!')

        self.org = Organization.objects.create(name='Batch03 Org', owner=self.owner)
        OrganizationMember.objects.create(organization=self.org, user=self.owner, role='owner')

        self.project = Project.objects.create(
            title='Field Survey Project',
            organization=self.org,
            owner=self.owner,
            status='deployed'
        )

        self.schema = {
            'title': 'Field Survey Form',
            'questions': [
                {'name': 'household_head', 'type': 'text', 'required': True, 'label': {'vi': 'Tên chủ hộ'}},
                {'name': 'num_members', 'type': 'integer', 'label': {'vi': 'Số thành viên'}},
                {'name': 'gps_location', 'type': 'geopoint', 'label': {'vi': 'Tọa độ GPS'}},
                {'name': 'house_photo', 'type': 'image', 'label': {'vi': 'Ảnh hiện trường'}},
                {'name': 'members', 'type': 'begin_repeat', 'label': {'vi': 'Thành viên hộ'}},
                {'name': 'member_name', 'type': 'text', 'label': {'vi': 'Tên thành viên'}},
                {'name': 'member_age', 'type': 'integer', 'label': {'vi': 'Tuổi'}},
                {'name': 'end_members', 'type': 'end_repeat'},
            ],
            'pages': []
        }

        self.form = FormAsset.objects.create(
            project=self.project,
            title='Field Survey Form',
            schema_data=self.schema,
            is_deployed=True,
            deployed_version='v1.0.0'
        )

        self.version = FormAssetVersion.objects.create(
            form_asset=self.form,
            version_tag='v1.0.0',
            schema_snapshot=self.schema,
            created_by=self.owner
        )

        self.authenticate(self.owner)

    def tearDown(self):
        self.override.disable()
        try:
            self.media.cleanup()
        except Exception:
            pass

    def authenticate(self, user):
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def authenticate_basic(self, user, password='StrongPassword123!'):
        cred = base64.b64encode(f'{user.email}:{password}'.encode('utf-8')).decode('utf-8')
        self.client.credentials(HTTP_AUTHORIZATION=f'Basic {cred}')

    # ==========================================
    # MODULE 02: OpenRosa Protocol Acceptance Tests
    # ==========================================

    def test_openrosa_form_list_head_negotiation(self):
        """ODK Collect sends HEAD request to discover OpenRosa version."""
        response = self.client.head('/api/v1/openrosa/formList')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get('X-OpenRosa-Version'), '1.0')

    def test_openrosa_form_list_xml_generation(self):
        """GET /api/v1/openrosa/formList returns valid OpenRosa XForms XML."""
        response = self.client.get('/api/v1/openrosa/formList')
        self.assertEqual(response.status_code, 200)
        self.assertIn('text/xml', response.headers.get('Content-Type', ''))
        self.assertEqual(response.headers.get('X-OpenRosa-Version'), '1.0')

        xml = response.content.decode('utf-8')
        self.assertIn('<xforms xmlns="http://openrosa.org/xforms">', xml)
        self.assertIn(f'<formID>{self.form.id}</formID>', xml)
        self.assertIn('<name>Field Survey Form</name>', xml)
        self.assertIn('<version>v1.0.0</version>', xml)
        self.assertIn('<downloadUrl>', xml)
        self.assertIn('<manifestUrl>', xml)

    def test_project_scoped_openrosa_form_list(self):
        """Project-scoped formList returns only forms belonging to that project."""
        response = self.client.get(f'/api/v1/openrosa/{self.project.id}/formList')
        self.assertEqual(response.status_code, 200)
        xml = response.content.decode('utf-8')
        self.assertIn(f'<formID>{self.form.id}</formID>', xml)

    def test_openrosa_xform_download(self):
        """Download canonical ODK XForms XML document."""
        response = self.client.get(f'/api/v1/openrosa/forms/{self.form.id}/form.xml')
        self.assertEqual(response.status_code, 200)
        self.assertIn('text/xml', response.headers.get('Content-Type', ''))
        xml = response.content.decode('utf-8')
        self.assertIn('<h:html', xml)
        self.assertIn('<model>', xml)
        self.assertIn(f'<data id="{self.form.id}" version="v1.0.0">', xml)
        self.assertIn('<household_head/>', xml)
        self.assertIn('<bind nodeset="/data/household_head" type="string" required="true()"/>', xml)
        self.assertIn('<bind nodeset="/data/gps_location" type="geopoint"/>', xml)

    def test_openrosa_submission_head_negotiation(self):
        """ODK Collect sends HEAD before POST to check OpenRosa support and max payload size."""
        response = self.client.head('/api/v1/openrosa/submission')
        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.headers.get('X-OpenRosa-Version'), '1.0')
        self.assertEqual(response.headers.get('X-OpenRosa-Accept-Content-Length'), '10485760')

    def test_openrosa_submission_post_multipart_with_xml_and_media(self):
        """Collect submits multipart/form-data with xml_submission_file, repeat groups, GPS and photo."""
        instance_id = f'uuid:{uuid.uuid4()}'
        xml_content = f"""<?xml version="1.0" encoding="utf-8"?>
<data id="{self.form.id}" version="v1.0.0">
    <meta>
        <instanceID>{instance_id}</instanceID>
    </meta>
    <household_head>Nguyen Van Thang</household_head>
    <num_members>2</num_members>
    <gps_location>14.0583 108.2772 750.5 4.2</gps_location>
    <house_photo>field_house.jpg</house_photo>
    <members>
        <member_name>Nguyen Van A</member_name>
        <member_age>12</member_age>
    </members>
    <members>
        <member_name>Nguyen Thi B</member_name>
        <member_age>8</member_age>
    </members>
</data>"""

        xml_file = SimpleUploadedFile('xml_submission_file', xml_content.encode('utf-8'), content_type='text/xml')
        img_file = SimpleUploadedFile('field_house.jpg', b'dummy-jpeg-binary-image-data', content_type='image/jpeg')

        response = self.client.post(
            '/api/v1/openrosa/submission',
            {'xml_submission_file': xml_file, 'field_house.jpg': img_file},
            format='multipart'
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.headers.get('X-OpenRosa-Version'), '1.0')
        resp_xml = response.content.decode('utf-8')
        self.assertIn('<OpenRosaResponse xmlns="http://openrosa.org/openrosa/response">', resp_xml)
        self.assertIn('<message nature="submit_success">', resp_xml)

        # Verify submission saved correctly into database
        sub = Submission.objects.get(submission_uuid=instance_id.replace('uuid:', ''))
        self.assertEqual(sub.answers.get('household_head'), 'Nguyen Van Thang')
        self.assertEqual(sub.answers.get('num_members'), 2)
        self.assertAlmostEqual(sub.location.get('latitude'), 14.0583, places=3)
        self.assertAlmostEqual(sub.location.get('longitude'), 108.2772, places=3)
        self.assertAlmostEqual(sub.location.get('altitude'), 750.5, places=1)
        self.assertAlmostEqual(sub.location.get('accuracy'), 4.2, places=1)

        # Verify repeat group preservation
        members = sub.answers.get('members')
        self.assertIsInstance(members, list)
        self.assertEqual(len(members), 2)
        self.assertEqual(members[0]['member_name'], 'Nguyen Van A')
        self.assertEqual(members[1]['member_age'], '8')

        # Verify binary media attachment
        attachment = SubmissionAttachment.objects.get(submission=sub)
        self.assertEqual(attachment.original_name, 'field_house.jpg')
        with attachment.file.open('rb') as f:
            self.assertEqual(f.read(), b'dummy-jpeg-binary-image-data')

    def test_openrosa_submission_idempotency(self):
        """Submitting the same instanceID twice returns 201 without creating duplicate records."""
        instance_id = f'uuid:{uuid.uuid4()}'
        xml_content = f"""<data id="{self.form.id}" version="v1.0.0">
            <meta><instanceID>{instance_id}</instanceID></meta>
            <household_head>Le Van C</household_head>
        </data>"""

        xml_file1 = SimpleUploadedFile('xml_submission_file', xml_content.encode('utf-8'), content_type='text/xml')
        resp1 = self.client.post('/api/v1/openrosa/submission', {'xml_submission_file': xml_file1}, format='multipart')
        self.assertEqual(resp1.status_code, 201)

        # Duplicate submit
        xml_file2 = SimpleUploadedFile('xml_submission_file', xml_content.encode('utf-8'), content_type='text/xml')
        resp2 = self.client.post('/api/v1/openrosa/submission', {'xml_submission_file': xml_file2}, format='multipart')
        self.assertEqual(resp2.status_code, 201)

        count = Submission.objects.filter(submission_uuid=instance_id.replace('uuid:', '')).count()
        self.assertEqual(count, 1)

    def test_openrosa_basic_auth(self):
        """OpenRosa supports standard HTTP Basic Authentication from ODK Collect."""
        self.authenticate_basic(self.owner)
        response = self.client.get('/api/v1/openrosa/formList')
        self.assertEqual(response.status_code, 200)

    def test_openrosa_outsider_forbidden(self):
        """Outsider without permissions cannot download or access forms."""
        self.authenticate(self.outsider)
        response = self.client.get(f'/api/v1/openrosa/forms/{self.form.id}/form.xml')
        self.assertEqual(response.status_code, 403)

    # ==========================================
    # MODULE 03: Dynamic Data Attachments Tests
    # ==========================================

    def test_data_attachment_csv_upload_vietnamese_utf8_with_bom(self):
        """Upload CSV with UTF-8 Vietnamese diacritics and BOM."""
        csv_text = '\ufeffma_ho,chu_ho,dia_chi,so_khau\nH001,Nguyễn Văn Hoàng,Gia Lai,4\nH002,Trần Thị Mai,Đắk Lắk,5\n'
        csv_file = SimpleUploadedFile('danh_sach_ho.csv', csv_text.encode('utf-8'), content_type='text/csv')

        response = self.client.post(
            f'/api/v1/projects/{self.project.id}/attachments/upload-csv/',
            {'file': csv_file, 'name': 'Danh sách hộ'},
            format='multipart'
        )

        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data['recordCount'], 2)
        self.assertEqual(data['columns'], ['ma_ho', 'chu_ho', 'dia_chi', 'so_khau'])
        self.assertTrue(data['checksum'])

        att_id = data['id']
        att = DataAttachment.objects.get(id=att_id)
        self.assertEqual(att.record_count, 2)
        self.assertTrue(att.file)
        with att.file.open('rb') as f:
            import csv
            import io
            text = f.read().decode('utf-8-sig')
            rows = list(csv.DictReader(io.StringIO(text)))
            self.assertEqual(len(rows), 2)
            self.assertEqual(rows[0]['chu_ho'], 'Nguyễn Văn Hoàng')

    def test_data_attachment_pulldata_lookup(self):
        """Simulate XLSForm pulldata() query against attached CSV."""
        csv_text = 'id_code,village_name,target_quota\nV01,Buôn Ma Thuột,150\nV02,Pleiku,200\n'
        csv_file = SimpleUploadedFile('villages.csv', csv_text.encode('utf-8'), content_type='text/csv')

        upload_resp = self.client.post(
            f'/api/v1/projects/{self.project.id}/attachments/upload-csv/',
            {'file': csv_file, 'name': 'Villages'},
            format='multipart'
        )
        att_id = upload_resp.json()['id']

        # Lookup existing key
        lookup_resp = self.client.get(f'/api/v1/projects/{self.project.id}/attachments/{att_id}/lookup/?key=V02&key_column=id_code')
        self.assertEqual(lookup_resp.status_code, 200)
        lookup_data = lookup_resp.json()
        self.assertTrue(lookup_data['found'])
        self.assertEqual(lookup_data['row']['village_name'], 'Pleiku')
        self.assertEqual(lookup_data['row']['target_quota'], '200')

        # Lookup non-existent key
        not_found_resp = self.client.get(f'/api/v1/projects/{self.project.id}/attachments/{att_id}/lookup/?key=NON_EXIST')
        self.assertEqual(not_found_resp.status_code, 200)
        self.assertFalse(not_found_resp.json()['found'])

    def test_cross_project_attachment_sync(self):
        """Link project B to project A approved submissions and synchronize snapshot."""
        # Project A has approved submissions
        sub1 = Submission.objects.create(
            organization=self.org,
            project=self.project,
            form_asset=self.form,
            form_version=self.version,
            submission_uuid=f'{uuid.uuid4()}',
            answers={'household_head': 'Tran Van D', 'num_members': 3},
            validation_status='approved'
        )
        sub2 = Submission.objects.create(
            organization=self.org,
            project=self.project,
            form_asset=self.form,
            form_version=self.version,
            submission_uuid=f'{uuid.uuid4()}',
            answers={'household_head': 'Hoang Thi E', 'num_members': 5},
            validation_status='approved'
        )

        # Create Project B
        project_b = Project.objects.create(
            title='Followup Project',
            organization=self.org,
            owner=self.owner,
            status='deployed'
        )

        # Create cross_project attachment in Project B
        create_resp = self.client.post(
            f'/api/v1/projects/{project_b.id}/attachments/',
            {
                'name': 'Linked Baseline Data',
                'sourceType': 'cross_project',
                'sourceProjectId': self.project.id,
                'sourceFields': ['household_head', 'num_members'],
                'matchKey': 'household_head',
            },
            format='json'
        )
        self.assertEqual(create_resp.status_code, 201)
        att_id = create_resp.json()['id']

        # Trigger sync
        sync_resp = self.client.post(f'/api/v1/projects/{project_b.id}/attachments/{att_id}/sync/')
        self.assertEqual(sync_resp.status_code, 200)
        sync_data = sync_resp.json()
        self.assertEqual(sync_data['recordCount'], 2)
        self.assertTrue(sync_data['checksum'])

        # Verify lookup on synced data
        lookup_resp = self.client.get(f'/api/v1/projects/{project_b.id}/attachments/{att_id}/lookup/?key=Tran Van D&key_column=household_head')
        self.assertEqual(lookup_resp.status_code, 200)
        self.assertTrue(lookup_resp.json()['found'])
        self.assertEqual(lookup_resp.json()['row']['num_members'], '3')

    def test_data_attachment_cross_tenant_isolation(self):
        """Outsider cannot list, upload, or sync attachments of foreign project."""
        self.authenticate(self.outsider)

        # Listing attachments
        resp = self.client.get(f'/api/v1/projects/{self.project.id}/attachments/')
        self.assertEqual(resp.status_code, 403)

        # Uploading attachment
        csv_file = SimpleUploadedFile('hack.csv', b'id,val\n1,2', content_type='text/csv')
        resp = self.client.post(
            f'/api/v1/projects/{self.project.id}/attachments/upload-csv/',
            {'file': csv_file, 'name': 'Hack'},
            format='multipart'
        )
        self.assertEqual(resp.status_code, 403)
