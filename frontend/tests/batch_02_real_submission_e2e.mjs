import { chromium } from 'playwright';

const API = 'http://127.0.0.1:8000/api/v1';
const WEB = 'http://127.0.0.1:5173';
const stamp = Date.now();
const email = `batch02_${stamp}@example.com`;
const password = `Batch02!${stamp}`;
const outsiderEmail = `outsider_${stamp}@example.com`;

let testCount = 0;
let passCount = 0;

function assert(value, message) {
  testCount++;
  if (!value) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(message);
  }
  passCount++;
  console.log(`✅ PASS: ${message}`);
}

async function api(path, token, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  return { status: response.status, body, ok: response.ok };
}

console.log('==============================================================================');
console.log('🚀 MUNASHI TOOLBOX — BATCH 02 REAL SUBMISSION PIPELINE E2E ACCEPTANCE');
console.log('==============================================================================\n');

// 1. SETUP TENANTS & USERS
console.log('--- SETUP: Isolated Tenant, Project & Form Deployment ---');
const regOwner = await api('/auth/register/', null, {
  method: 'POST',
  body: JSON.stringify({ email, password, fullName: 'Batch 02 Field Lead' }),
});
assert(regOwner.status === 201, 'Owner user registered successfully');
const ownerToken = regOwner.body.token;

const regOutsider = await api('/auth/register/', null, {
  method: 'POST',
  body: JSON.stringify({ email: outsiderEmail, password, fullName: 'Cross Tenant Outsider' }),
});
assert(regOutsider.status === 201, 'Outsider user registered for cross-tenant isolation testing');
const outsiderToken = regOutsider.body.token;

const orgRes = await api('/organizations/', ownerToken, {
  method: 'POST',
  body: JSON.stringify({ name: `Field Research Org ${stamp}` }),
});
assert(orgRes.status === 201, 'Field Research Organization created');
const orgId = orgRes.body.id;

const projRes = await api('/projects/', ownerToken, {
  method: 'POST',
  body: JSON.stringify({ title: `Field Survey ${stamp}`, organizationId: orgId }),
});
assert(projRes.status === 201, 'Field Survey Project created');
const projectId = projRes.body.id;

// Deploy Form with text, number, repeat group, gps, photo
const formSchema = {
  title: 'Khảo sát Hộ Gia đình Thực địa',
  pages: [],
  questions: [
    { id: 'q-household', name: 'household', type: 'text', label: { vi: 'Tên chủ hộ', en: 'Household Head' }, required: true, order: 1 },
    { id: 'q-age', name: 'head_age', type: 'integer', label: { vi: 'Tuổi chủ hộ', en: 'Head Age' }, order: 2 },
    { id: 'q-members', name: 'members', type: 'repeat', label: { vi: 'Danh sách thành viên', en: 'Members' }, required: true, order: 3 },
    { id: 'q-gps', name: 'gps', type: 'gps', label: { vi: 'Tọa độ GPS', en: 'GPS Location' }, order: 4 },
    { id: 'q-photo', name: 'photo', type: 'image', label: { vi: 'Ảnh hiện trường', en: 'Field Photo' }, order: 5 },
  ],
};

const formRes = await api(`/projects/${projectId}/form/`, ownerToken, {
  method: 'PUT',
  body: JSON.stringify(formSchema),
});
assert(formRes.status === 200, 'Form schema configured with repeat groups, GPS and media');

const deployRes = await api(`/projects/${projectId}/form/deploy/`, ownerToken, {
  method: 'POST',
  body: JSON.stringify({ versionTag: 'v1.0-prod', notes: 'Production Release for Batch 02' }),
});
assert(deployRes.status === 200, 'Form successfully published and deployed as v1.0-prod');

// 2. SCENARIO 01 & 02: CREATE SUBMISSION WITH REPEAT GROUPS & GPS
console.log('\n--- SCENARIO 01 & 02: Submission Creation & Repeat Group Order ---');
const submissionUuid1 = crypto.randomUUID();
const idempotencyKey1 = `sub-key-1-${stamp}`;
const payload1 = {
  projectId,
  formId: formRes.body.id,
  formVersion: 'v1.0-prod',
  submissionUuid: submissionUuid1,
  idempotencyKey: idempotencyKey1,
  data: {
    household: 'Hộ ông Nguyễn Văn Đồng',
    head_age: 52,
    members: [
      { name: 'Nguyễn Văn Đồng', relation: 'Chủ hộ', age: 52 },
      { name: 'Trần Thị Mai', relation: 'Vợ', age: 48 },
      { name: 'Nguyễn Văn Hải', relation: 'Con trai', age: 22 },
    ],
    gps: { latitude: 10.762622, longitude: 106.660172, accuracy: 4.5 },
  },
  location: { latitude: 10.762622, longitude: 106.660172, accuracy: 4.5 },
};

const sub1Res = await api('/submissions/', ownerToken, {
  method: 'POST',
  headers: { 'Idempotency-Key': idempotencyKey1 },
  body: JSON.stringify(payload1),
});
assert(sub1Res.status === 201, 'Submission created successfully with HTTP 201');
const sub1 = sub1Res.body;
assert(Boolean(sub1.submissionUuid), 'Server assigned unique submission UUID');
assert(sub1.formVersion === 'v1.0-prod', 'Submission links to published version snapshot');
assert(Array.isArray(sub1.data.members) && sub1.data.members.length === 3, 'Repeat group members array has 3 entries');
assert(sub1.data.members[0].name === 'Nguyễn Văn Đồng', 'Repeat group member 1 order preserved');
assert(sub1.data.members[1].name === 'Trần Thị Mai', 'Repeat group member 2 order preserved');
assert(sub1.data.members[2].name === 'Nguyễn Văn Hải', 'Repeat group member 3 order preserved');
assert(sub1.location.latitude === 10.762622, 'GPS latitude persisted accurately');
assert(sub1.location.longitude === 106.660172, 'GPS longitude persisted accurately');
assert(sub1.revisionNumber === 1, 'Initial submission revision is 1');

// 3. SCENARIO 03: MEDIA UPLOAD, DEDUPLICATION, MIME & AUTHORIZED DOWNLOAD
console.log('\n--- SCENARIO 03: Media Upload, Deduplication & Authorized Download ---');
// PNG valid magic bytes: \x89PNG\r\n\x1a\n
const validPngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const pngBlob = new Blob([validPngBytes], { type: 'image/png' });
const formData = new FormData();
formData.append('file', pngBlob, 'field_photo.png');
formData.append('questionName', 'photo');

const uploadRes = await fetch(`${API}/submissions/${sub1.id}/attachments/`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${ownerToken}` },
  body: formData,
});
assert(uploadRes.status === 201, 'PNG media file uploaded with HTTP 201 Created');
const att = await uploadRes.json();
assert(att.fileName === 'field_photo.png', 'Attachment filename preserved');
assert(att.fileType === 'image', 'Attachment fileType correctly classified as image');
assert(att.mimeType === 'image/png', 'MIME type verified via magic bytes');

// Test Duplicate Attachment SHA-256 Prevention
const dupFormData = new FormData();
dupFormData.append('file', pngBlob, 'field_photo_duplicate.png');
dupFormData.append('questionName', 'photo');
const dupRes = await fetch(`${API}/submissions/${sub1.id}/attachments/`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${ownerToken}` },
  body: dupFormData,
});
assert(dupRes.status === 200, 'Duplicate file upload idempotently returns existing attachment (HTTP 200)');
const dupAtt = await dupRes.json();
assert(dupAtt.id === att.id, 'Duplicate file reuses same attachment ID via SHA-256');

// Authorized Download by Project Owner
const downloadRes = await fetch(`${API}/submissions/attachments/${att.id}/download/`, {
  headers: { Authorization: `Bearer ${ownerToken}` },
});
assert(downloadRes.status === 200, 'Authorized project member downloads attachment with HTTP 200');

// Test Invalid Magic Byte Rejection
const fakeFormData = new FormData();
fakeFormData.append('file', new Blob([new Uint8Array([0x00, 0x01, 0x02, 0x03])], { type: 'image/png' }), 'fake.png');
fakeFormData.append('questionName', 'photo');
const fakeRes = await fetch(`${API}/submissions/${sub1.id}/attachments/`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${ownerToken}` },
  body: fakeFormData,
});
assert(fakeRes.status === 400, 'Malformed media rejected with HTTP 400 Bad Request');

// 4. SCENARIO 04: REVISION HISTORY & OPTIMISTIC CONCURRENCY LOCKING
console.log('\n--- SCENARIO 04: Revision History & Optimistic Concurrency ---');
const updatedData = { ...sub1.data, head_age: 53, household: 'Hộ ông Nguyễn Văn Đồng (Đã sửa)' };
const rev2Res = await api(`/submissions/${sub1.id}/`, ownerToken, {
  method: 'PUT',
  body: JSON.stringify({ data: updatedData, expectedRevision: 1 }),
});
assert(rev2Res.status === 200, 'Submission successfully updated to revision 2');
assert(rev2Res.body.revisionNumber === 2, 'Revision counter incremented to 2');
assert(rev2Res.body.data.head_age === 53, 'Updated field persisted in database');

// Stale Update with expectedRevision 1 should fail with HTTP 409 Conflict
const staleRes = await api(`/submissions/${sub1.id}/`, ownerToken, {
  method: 'PUT',
  body: JSON.stringify({ data: updatedData, expectedRevision: 1 }),
});
assert(staleRes.status === 409, 'Stale concurrent update rejected with HTTP 409 Conflict');

// Verify Revision History List
const revHistoryRes = await api(`/submissions/${sub1.id}/revisions/`, ownerToken);
assert(revHistoryRes.status === 200, 'Revision history endpoint responds with HTTP 200');
assert(revHistoryRes.body.length === 2, 'Revision history contains exactly 2 revisions');
assert(revHistoryRes.body[0].revisionNumber === 1, 'First revision snapshot preserved');
assert(revHistoryRes.body[1].revisionNumber === 2, 'Second revision snapshot preserved');

// 5. SCENARIO 05: IDEMPOTENCY & DEDUPLICATION
console.log('\n--- SCENARIO 05: Idempotency & Deduplication ---');
const retryRes = await api('/submissions/', ownerToken, {
  method: 'POST',
  headers: { 'Idempotency-Key': idempotencyKey1 },
  body: JSON.stringify(payload1),
});
assert(retryRes.status === 200, 'Identical retry with same idempotency key returns existing submission (HTTP 200)');
assert(retryRes.body.id === sub1.id, 'Retried submission matches original ID');

// Altered payload with same key returns HTTP 409 Conflict
const alteredPayload = { ...payload1, data: { ...payload1.data, household: 'Completely Different' } };
const conflictRes = await api('/submissions/', ownerToken, {
  method: 'POST',
  headers: { 'Idempotency-Key': idempotencyKey1 },
  body: JSON.stringify(alteredPayload),
});
assert(conflictRes.status === 409, 'Conflicting payload under same idempotency key rejected with HTTP 409');

// 6. SCENARIO 06: CROSS-TENANT ISOLATION
console.log('\n--- SCENARIO 06: Cross-Tenant Security Isolation ---');
const outsiderGetSub = await api(`/submissions/${sub1.id}/`, outsiderToken);
assert(outsiderGetSub.status === 404, 'Outsider tenant cannot read submission (HTTP 404 Not Found)');

const outsiderUpdateSub = await api(`/submissions/${sub1.id}/`, outsiderToken, {
  method: 'PUT',
  body: JSON.stringify({ data: { household: 'Hacked' }, expectedRevision: 2 }),
});
assert(outsiderUpdateSub.status === 403, 'Outsider tenant denied edit submission access (HTTP 403 Forbidden)');

const outsiderValidateSub = await api(`/submissions/${sub1.id}/validation/`, outsiderToken, {
  method: 'PUT',
  body: JSON.stringify({ status: 'approved' }),
});
assert(outsiderValidateSub.status === 403, 'Outsider tenant denied validation update access (HTTP 403 Forbidden)');

const outsiderDownload = await fetch(`${API}/submissions/attachments/${att.id}/download/`, {
  headers: { Authorization: `Bearer ${outsiderToken}` },
});
assert(outsiderDownload.status === 403, 'Outsider tenant denied media attachment download (HTTP 403 Forbidden)');

// 7. SCENARIO 07: VALIDATION STATUS & QUERY FILTERING
console.log('\n--- SCENARIO 07: Validation Status & Filtering ---');
const valRes = await api(`/submissions/${sub1.id}/validation/`, ownerToken, {
  method: 'PUT',
  body: JSON.stringify({ status: 'approved' }),
});
assert(valRes.status === 200, 'Owner updated validation status to "approved"');
assert(valRes.body.validationStatus === 'approved', 'Validation status persists as "approved"');

const filterRes = await api(`/submissions/?projectId=${projectId}&status=approved&gps=has_gps&search=${encodeURIComponent('Đồng')}`, ownerToken);
assert(filterRes.status === 200, 'Filter submissions endpoint responds with HTTP 200');
assert(filterRes.body.count === 1, 'Search by name, status=approved, and gps=has_gps returns exactly 1 submission');

// 8. REAL BROWSER UI INTEGRATION
console.log('\n--- REAL BROWSER UI TEST (PLAYWRIGHT) ---');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.goto(`${WEB}/login`);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard');
  assert(page.url().includes('/dashboard'), 'Logged into web dashboard via UI');

  // Navigate to Project Data Submissions Tab
  await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });
  await page.locator('#project-tab-data').click();
  await page.waitForTimeout(1000);

  // Verify submission in Data Table
  const tbody = page.locator('tbody').first();
  const uuidPrefix = sub1.submissionUuid.substring(0, 16);
  assert(await tbody.getByText(uuidPrefix, { exact: false }).first().isVisible(),
    'Submission UUID rendered in Data Table');
  assert(await tbody.getByText('Đã duyệt', { exact: false }).first().isVisible(),
    'Validation status "Đã duyệt" badge rendered in table');
  assert(await tbody.getByText('Hộ ông Nguyễn Văn Đồng', { exact: false }).first().isVisible(),
    'Household head name rendered in Data Table');

  // Open Detail Drawer
  await page.locator('button[title="Xem chi tiết phiếu"]').first().click();
  await page.waitForTimeout(500);

  assert(await page.getByText('Nguyễn Văn Đồng', { exact: false }).first().isVisible(),
    'Repeat group member "Nguyễn Văn Đồng" rendered in Detail Drawer');
  assert(await page.getByText('Trần Thị Mai', { exact: false }).first().isVisible(),
    'Repeat group member "Trần Thị Mai" rendered in Detail Drawer');
  assert(await page.getByText('10.762622', { exact: false }).first().isVisible(),
    'GPS latitude rendered accurately in Detail Drawer');

  console.log(`\n==============================================================================`);
  console.log(`🎉 BATCH 02 COMPLETE E2E ACCEPTANCE: ${passCount}/${testCount} ASSERTIONS PASSED (100%)`);
  console.log(`==============================================================================`);
} finally {
  await browser.close();
}
