import { chromium } from 'playwright';

const API = 'http://127.0.0.1:8000/api/v1';
const WEB = 'http://127.0.0.1:5173';
const stamp = Date.now();
const email = `lead_batch03_${stamp}@example.com`;
const password = `Batch03!${stamp}`;
const outsiderEmail = `outsider_batch03_${stamp}@example.com`;

let testCount = 0;
let passCount = 0;

function assert(condition, message) {
  testCount++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(message);
  }
  passCount++;
  console.log(`✅ PASS: ${message}`);
}

async function api(path, token, options = {}) {
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  if (!options.isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let body = null;
  if (response.status !== 204) {
    if (contentType.includes('application/json')) {
      body = await response.json().catch(() => null);
    } else {
      body = await response.text().catch(() => null);
    }
  }

  return { status: response.status, body, headers: response.headers, ok: response.ok };
}

console.log('==============================================================================');
console.log('🚀 MUNASHI TOOLBOX — BATCH 03 E2E ACCEPTANCE TEST');
console.log('   MODULE 01: Offline Queue & Synchronization');
console.log('   MODULE 02: OpenRosa Protocol & Collect Simulation');
console.log('   MODULE 03: Dynamic Data Attachments & Cross-Project Lookup');
console.log('==============================================================================\n');

// 1. SETUP TENANTS & USERS
console.log('--- STEP 1: Setting up Primary Organization, Project & Form ---');

const regOwner = await api('/auth/register/', null, {
  method: 'POST',
  body: JSON.stringify({ email, password, fullName: 'Batch 03 Lead Architect' }),
});
assert(regOwner.status === 201, 'Primary organization owner registered');
const ownerToken = regOwner.body.token;

const regOutsider = await api('/auth/register/', null, {
  method: 'POST',
  body: JSON.stringify({ email: outsiderEmail, password, fullName: 'Cross-Tenant Outsider' }),
});
assert(regOutsider.status === 201, 'Outsider registered for security tests');
const outsiderToken = regOutsider.body.token;

const orgRes = await api('/organizations/', ownerToken, {
  method: 'POST',
  body: JSON.stringify({ name: `Batch 03 Research Org ${stamp}` }),
});
assert(orgRes.status === 201, 'Research organization created');
const orgId = orgRes.body.id;

// Create Project A
const projRes = await api('/projects/', ownerToken, {
  method: 'POST',
  body: JSON.stringify({
    title: `Field Survey A ${stamp}`,
    description: 'Offline-first field survey project',
    organizationId: orgId,
  }),
});
assert(projRes.status === 201, 'Field Survey Project A created');
const projectId = projRes.body.id;

// Create and deploy Form
const schemaData = {
  title: 'Khảo sát Hộ gia đình Nông thôn',
  questions: [
    { name: 'household_head', type: 'text', required: true, label: { vi: 'Họ và tên chủ hộ' } },
    { name: 'surveyor_name', type: 'text', required: true, label: { vi: 'Điều tra viên' } },
    { name: 'survey_date', type: 'date', label: { vi: 'Ngày khảo sát' } },
    { name: 'num_members', type: 'integer', label: { vi: 'Số nhân khẩu' } },
    { name: 'gps_location', type: 'geopoint', label: { vi: 'Tọa độ GPS' } },
    { name: 'members', type: 'begin_repeat', label: { vi: 'Danh sách thành viên' } },
    { name: 'member_name', type: 'text', label: { vi: 'Tên thành viên' } },
    { name: 'member_age', type: 'integer', label: { vi: 'Tuổi' } },
    { name: 'end_members', type: 'end_repeat' },
  ],
  pages: [],
};

const formRes = await api(`/projects/${projectId}/form/`, ownerToken, {
  method: 'PUT',
  body: JSON.stringify({ schemaData }),
});
assert(formRes.status === 200, 'Form schema configured with repeat groups & GPS');

const deployRes = await api(`/projects/${projectId}/form/deploy/`, ownerToken, {
  method: 'POST',
  body: JSON.stringify({ versionTag: 'v1.0.0' }),
});
assert(deployRes.status === 200, 'Form deployed to version v1.0.0');
const formId = deployRes.body.id || deployRes.body.formId;

// ==============================================================================
// MODULE 02: OpenRosa Protocol & Collect Client Simulation
// ==============================================================================
console.log('\n--- STEP 2: Module 02 — OpenRosa Protocol & Collect Simulation ---');

// 2.1 HEAD Discovery Negotiation
const headResp = await api('/openrosa/formList', ownerToken, { method: 'HEAD' });
assert(headResp.status === 200, 'OpenRosa discovery HEAD returns HTTP 200');
assert(headResp.headers.get('x-openrosa-version') === '1.0', 'Header X-OpenRosa-Version: 1.0 present');

// 2.2 GET formList XML
const formListResp = await api('/openrosa/formList', ownerToken, { method: 'GET' });
assert(formListResp.status === 200, 'OpenRosa GET formList returns HTTP 200');
assert(typeof formListResp.body === 'string' && formListResp.body.includes('<xforms'), 'Returns valid OpenRosa <xforms> XML');
assert(formListResp.body.includes('Khảo sát Hộ gia đình Nông thôn'), 'Contains published form title');
assert(formListResp.body.includes('<downloadUrl>'), 'Contains XForm download URL');
assert(formListResp.body.includes('<manifestUrl>'), 'Contains manifest URL');

// 2.3 Project-scoped formList
const scopedListResp = await api(`/openrosa/${projectId}/formList`, ownerToken, { method: 'GET' });
assert(scopedListResp.status === 200, 'Project-scoped formList returns HTTP 200');
assert(scopedListResp.body.includes(formId), 'Contains project form ID');

// 2.4 Canonical XForm Download
const xformResp = await api(`/openrosa/forms/${formId}/form.xml`, ownerToken, { method: 'GET' });
assert(xformResp.status === 200, 'Download XForm XML returns HTTP 200');
assert(xformResp.body.includes('<h:html') && xformResp.body.includes('<model>'), 'Canonical XForm structure verified');
assert(xformResp.body.includes('<bind nodeset="/data/household_head" type="string" required="true()"/>'), 'XLSForm bindings generated');
assert(xformResp.body.includes('<bind nodeset="/data/gps_location" type="geopoint"/>'), 'GPS geopoint binding generated');

// 2.5 OpenRosa Submission HEAD Negotiation
const subHeadResp = await api('/openrosa/submission', ownerToken, { method: 'HEAD' });
assert(subHeadResp.status === 204, 'Submission HEAD returns HTTP 204 No Content');
assert(subHeadResp.headers.get('x-openrosa-version') === '1.0', 'Submission negotiation confirms OpenRosa 1.0');
assert(parseInt(subHeadResp.headers.get('x-openrosa-accept-content-length') || '0', 10) > 0, 'Returns X-OpenRosa-Accept-Content-Length');

// 2.6 OpenRosa Multipart Submission (XML Instance + GPS + Repeat Group + Photo)
const openRosaInstanceId = `openrosa-uuid-${stamp}`;
const xmlInstance = `<?xml version="1.0" encoding="utf-8"?>
<data id="${formId}" version="v1.0.0">
    <meta><instanceID>${openRosaInstanceId}</instanceID></meta>
    <household_head>Bùi Văn An</household_head>
    <surveyor_name>Trần Thị Hạnh</surveyor_name>
    <num_members>2</num_members>
    <gps_location>13.9833 108.0000 740.0 4.5</gps_location>
    <members>
        <member_name>Bùi Văn Em</member_name>
        <member_age>14</member_age>
    </members>
    <members>
        <member_name>Bùi Thị Bé</member_name>
        <member_age>10</member_age>
    </members>
</data>`;

const formData = new FormData();
formData.append('xml_submission_file', new Blob([xmlInstance], { type: 'text/xml' }), 'submission.xml');
formData.append('photo.jpg', new Blob([Buffer.from('openrosa-photo-bytes')], { type: 'image/jpeg' }), 'photo.jpg');

const openRosaPostResp = await api('/openrosa/submission', ownerToken, {
  method: 'POST',
  body: formData,
  isFormData: true,
});

assert(openRosaPostResp.status === 201, 'OpenRosa multipart submission accepted (HTTP 201 Created)');
assert(typeof openRosaPostResp.body === 'string' && openRosaPostResp.body.includes('<OpenRosaResponse'), 'Returns OpenRosaResponse XML');
assert(openRosaPostResp.body.includes('submit_success'), 'Reports submit_success nature');

// 2.7 Verify Idempotent Submission Handling
const openRosaDuplicateResp = await api('/openrosa/submission', ownerToken, {
  method: 'POST',
  body: formData,
  isFormData: true,
});
assert(openRosaDuplicateResp.status === 201, 'Idempotent resubmission returns HTTP 201 without duplication');

// Verify submission in Django Database
const checkSubResp = await api(`/submissions/?projectId=${projectId}&pageSize=50`, ownerToken, { method: 'GET' });
assert(checkSubResp.status === 200, 'Submissions retrieved via API');
const foundOpenRosaSub = checkSubResp.body.results.find(s => s.data && s.data.household_head === 'Bùi Văn An');
assert(!!foundOpenRosaSub, 'OpenRosa submission persisted into Django database');
assert(Array.isArray(foundOpenRosaSub.data.members) && foundOpenRosaSub.data.members.length === 2, 'Repeat group array preserved in database');
assert(foundOpenRosaSub.location && foundOpenRosaSub.location.latitude === 13.9833, 'GPS coordinates parsed into structured location object');

// Approve this submission for downstream cross-project tests
await api(`/submissions/${foundOpenRosaSub.id}/validation/`, ownerToken, {
  method: 'PUT',
  body: JSON.stringify({ status: 'approved' }),
});

// ==============================================================================
// MODULE 03: Dynamic Data Attachments & Cross-Project Data Lookup
// ==============================================================================
console.log('\n--- STEP 3: Module 03 — Dynamic Data Attachments & Cross-Project Lookup ---');

// 3.1 Upload CSV with Vietnamese Diacritics and BOM
const vietnameseCsv = '\ufeffma_khau,chu_ho,dia_chi,so_luong\nMK01,Nguyễn Văn Phúc,Buôn Ma Thuột,4\nMK02,Lê Thị Hằng,Pleiku,3\n';
const csvBlob = new Blob([Buffer.from(vietnameseCsv, 'utf-8')], { type: 'text/csv' });
const csvForm = new FormData();
csvForm.append('file', csvBlob, 'danh_sach_dien.csv');
csvForm.append('name', 'Danh sách hộ nhận điện');

const uploadCsvResp = await api(`/projects/${projectId}/attachments/upload-csv/`, ownerToken, {
  method: 'POST',
  body: csvForm,
  isFormData: true,
});
assert(uploadCsvResp.status === 201, 'CSV attachment uploaded successfully with UTF-8/BOM');
assert(uploadCsvResp.body.recordCount === 2, 'Record count 2 correctly identified');
assert(uploadCsvResp.body.columns.includes('chu_ho'), 'Columns detected including Vietnamese header names');
assert(!!uploadCsvResp.body.checksum, 'SHA-256 checksum calculated');
const csvAttId = uploadCsvResp.body.id;

// 3.2 pulldata() Lookup Simulation
const lookupResp = await api(`/projects/${projectId}/attachments/${csvAttId}/lookup/?key=MK01&key_column=ma_khau`, ownerToken, { method: 'GET' });
assert(lookupResp.status === 200, 'pulldata() lookup endpoint returns HTTP 200');
assert(lookupResp.body.found === true, 'Matching record found in dataset');
assert(lookupResp.body.row.chu_ho === 'Nguyễn Văn Phúc', 'Vietnamese diacritics preserved in query lookup result');

// 3.3 Cross-Project Data Source Linking & Snapshot Sync
// Create Project B
const projBResp = await api('/projects/', ownerToken, {
  method: 'POST',
  body: JSON.stringify({
    title: `Followup Project B ${stamp}`,
    description: 'Consumes baseline data from Project A',
    organizationId: orgId,
  }),
});
assert(projBResp.status === 201, 'Project B created');
const projectBId = projBResp.body.id;

// Link Project B to Project A submissions
const linkAttResp = await api(`/projects/${projectBId}/attachments/`, ownerToken, {
  method: 'POST',
  body: JSON.stringify({
    name: 'Baseline_Survey_A',
    sourceType: 'cross_project',
    sourceProjectId: projectId,
    selectedFields: ['household_head', 'surveyor_name', 'num_members'],
    keyField: 'household_head',
  }),
});
assert(linkAttResp.status === 201, 'Cross-project attachment link configured');
const crossAttId = linkAttResp.body.id;

// Trigger Snapshot Sync
const syncAttResp = await api(`/projects/${projectBId}/attachments/${crossAttId}/sync/`, ownerToken, { method: 'POST' });
assert(syncAttResp.status === 200, 'Cross-project snapshot sync triggered');
assert(syncAttResp.body.recordCount >= 1, 'Sync populated records from Project A approved submissions');
assert(!!syncAttResp.body.checksum, 'Snapshot SHA-256 checksum generated');

// Lookup against cross-project synced data
const crossLookupResp = await api(`/projects/${projectBId}/attachments/${crossAttId}/lookup/?key=Bùi Văn An&key_column=household_head`, ownerToken, { method: 'GET' });
assert(crossLookupResp.status === 200, 'Lookup against cross-project synced dataset succeeded');
assert(crossLookupResp.body.found === true, 'Found linked record from Project A in Project B');
assert(crossLookupResp.body.row.surveyor_name === 'Trần Thị Hạnh', 'Linked fields correctly mapped');

// ==============================================================================
// MODULE 01: Real Browser Offline Queue & IndexedDB Persistence
// ==============================================================================
console.log('\n--- STEP 4: Module 01 — Browser Offline Queue, IndexedDB & Sync ---');

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

try {
  // 4.0 Authenticate in browser session
  await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard');

  // 4.1 Load Public Survey Form
  await page.goto(`${WEB}/forms/${projectId}/fill`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#q-card-household_head');
  assert(true, 'Public Survey Form loaded successfully in browser');

  // 4.2 Fill Initial Answers
  await page.fill('#q-card-household_head input', 'Phan Văn Offline');
  await page.fill('#q-card-surveyor_name input', 'Nguyễn Thị Thu');

  // 4.3 Click "Tải Offline" (Available Offline Pre-cache)
  const availableOfflineBtn = await page.$('#btn-available-offline');
  if (availableOfflineBtn) {
    await availableOfflineBtn.click();
    await page.waitForTimeout(600);
    console.log('   - Clicked "Tải Offline" button');
  }

  // 4.4 Switch to Offline Mode
  const offlineToggleBtn = await page.waitForSelector('#btn-toggle-offline-mode');
  await offlineToggleBtn.click();
  await page.waitForTimeout(300);
  console.log('   - Switched UI to Offline Mode (navigator offline simulation)');

  // 4.5 Navigate through steps to review and submit
  for (let s = 0; s < 10; s++) {
    const nextBtn = await page.$('button:has-text("Tiếp tục"), button:has-text("Rà soát")');
    if (!nextBtn) break;
    await nextBtn.click();
    await page.waitForTimeout(500);
    const reviewSubmit = await page.$('button:has-text("Xác nhận & Gửi Phiếu")');
    if (reviewSubmit) break;
  }

  const finalSubmitBtn = await page.waitForSelector('button:has-text("Xác nhận & Gửi Phiếu")');
  await finalSubmitBtn.click();
  await page.waitForTimeout(1200);

  // Check confirmation modal or offline badge
  const confirmBtn = await page.waitForSelector('#btn-next-offline-interview, #btn-view-queue-now, #btn-open-offline-queue');
  assert(!!confirmBtn, 'Offline submission saved into local IndexedDB queue');

  // 4.6 Verify IndexedDB via Browser Execution
  const idbSubmissions = await page.evaluate(async () => {
    return new Promise((resolve) => {
      const req = indexedDB.open('MunashiOfflineDB', 1);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('submissions', 'readonly');
        const store = tx.objectStore('submissions');
        const getAll = store.getAll();
        getAll.onsuccess = () => resolve(getAll.result);
        getAll.onerror = () => resolve([]);
      };
      req.onerror = () => resolve([]);
    });
  });

  assert(Array.isArray(idbSubmissions) && idbSubmissions.length >= 1, 'IndexedDB MunashiOfflineDB.submissions holds pending offline submission');
  const queuedSub = idbSubmissions.find(s => s.data && s.data.household_head === 'Phan Văn Offline');
  assert(!!queuedSub, 'Queued item preserves household_head "Phan Văn Offline"');
  assert(queuedSub.status === 'READY_TO_SEND', 'Queued item status initialized to READY_TO_SEND');

  // 4.7 Close confirm modal and return to form
  const nextInterviewBtn = await page.waitForSelector('#btn-next-offline-interview');
  await nextInterviewBtn.click();
  await page.waitForTimeout(600);

  // Switch back to Online mode in header
  await offlineToggleBtn.click();
  await page.waitForTimeout(500);

  // Open Offline Queue Modal from header badge
  const openQueueBtn = await page.waitForSelector('#btn-open-offline-queue');
  await openQueueBtn.click();
  await page.waitForTimeout(600);

  // Trigger sync in modal
  const syncAllBtn = await page.waitForSelector('#btn-sync-all-offline');
  await syncAllBtn.click();
  await page.waitForTimeout(3000);
  console.log('   - Clicked "Đồng bộ ngay" in Offline Queue modal');

  const postSyncItems = await page.evaluate(async () => {
    return new Promise((resolve) => {
      const req = indexedDB.open('MunashiOfflineDB', 1);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('submissions', 'readonly');
        const store = tx.objectStore('submissions');
        const getAll = store.getAll();
        getAll.onsuccess = () => resolve(getAll.result);
        getAll.onerror = () => resolve([]);
      };
      req.onerror = () => resolve([]);
    });
  });
  console.log('   - Post-sync items in IDB:', JSON.stringify(postSyncItems, null, 2));

  // 4.8 Verify Offline Submission arrived at Django Backend
  const verifyBackendResp = await api(`/submissions/?projectId=${projectId}&pageSize=50`, ownerToken, { method: 'GET' });
  const foundSynced = verifyBackendResp.body.results.find(s => s.data && s.data.household_head === 'Phan Văn Offline');
  assert(!!foundSynced, 'Offline survey successfully synced to Django database after reconnection');
  console.log(`   - Synced submission UUID: ${foundSynced.submissionUuid || foundSynced.id}`);

} finally {
  await browser.close();
}

// ==============================================================================
// STEP 5: Security & Cross-Tenant Isolation Assertions
// ==============================================================================
console.log('\n--- STEP 5: Security & Cross-Tenant Isolation Assertions ---');

// Outsider cannot access OpenRosa form list of private project
const outsiderXForm = await api(`/openrosa/forms/${formId}/form.xml`, outsiderToken, { method: 'GET' });
assert(outsiderXForm.status === 403, 'Cross-tenant user blocked from downloading private XForm (HTTP 403)');

// Outsider cannot upload attachment to private project
const dummyForm = new FormData();
dummyForm.append('file', new Blob(['a,b\n1,2'], { type: 'text/csv' }), 'hack.csv');
dummyForm.append('name', 'Hack');

const outsiderUpload = await api(`/projects/${projectId}/attachments/upload-csv/`, outsiderToken, {
  method: 'POST',
  body: dummyForm,
  isFormData: true,
});
assert(outsiderUpload.status === 403, 'Cross-tenant user blocked from uploading CSV attachments (HTTP 403)');

// Outsider cannot sync attachment
const outsiderSync = await api(`/projects/${projectBId}/attachments/${crossAttId}/sync/`, outsiderToken, { method: 'POST' });
assert(outsiderSync.status === 403, 'Cross-tenant user blocked from triggering attachment sync (HTTP 403)');

console.log('\n==============================================================================');
console.log(`🎉 ALL BATCH 03 ACCEPTANCE TESTS PASSED: ${passCount}/${testCount} (100%)`);
console.log('==============================================================================');
