import { chromium } from 'playwright';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const WEB = 'http://localhost';
const API_URL = `${WEB}/api/v1`;
const ADMIN_EMAIL = 'admin@munashi.org';
const ADMIN_PASS = 'MunashiAdmin2026!';

async function api(endpoint, token, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!options.isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body,
  });
  let body = null;
  const cType = res.headers.get('content-type') || '';
  if (cType.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }
  return { status: res.status, body };
}

async function runE2EAcceptance() {
  console.log('==============================================================================');
  console.log(' MUNASHI TOOLBOX — REAL E2E ACCEPTANCE TEST');
  console.log(' BUGS: GPS MAP PIN, GEOLOCATION SUBMISSION, DYNAMIC DATA TABLE, FILE EXPORT');
  console.log('==============================================================================\n');

  // Authenticate API
  console.log('[*] Step 0: Super Admin API Authentication...');
  const authRes = await api('/auth/login/', null, {
    method: 'POST',
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASS }),
  });
  assert.strictEqual(authRes.status, 200, `Login failed: ${JSON.stringify(authRes.body)}`);
  const token = authRes.body.token || authRes.body.access;
  console.log('✅ Super Admin API token retrieved successfully.\n');

  // 1. Create a dedicated test project with dynamic questions including a required geopoint
  console.log('[*] Step 1: Creating a dedicated Project with dynamic schema & required geopoint...');
  const projSlug = `test_gps_proj_${Date.now()}`;
  const createProjRes = await api('/projects/', token, {
    method: 'POST',
    body: JSON.stringify({
      title: `Khảo sát Hạ tầng & GPS Thực địa ${Date.now()}`,
      slug: projSlug,
      description: 'Dự án kiểm thử tự động GPS, Table động và Export Celery',
      sector: 'infrastructure',
    }),
  });
  assert(createProjRes.status === 201 || createProjRes.status === 200, `Project creation failed: ${JSON.stringify(createProjRes.body)}`);
  const project = createProjRes.body;
  const projectId = project.id;
  console.log(`✅ Project created: "${project.title}" (ID: ${projectId}, Slug: ${project.slug})`);

  // Deploy FormAsset with dynamic questions
  console.log('[*] Step 2: Updating & Deploying FormAsset with dynamic questions (site_name, facility_type, site_gps)...');
  const schemaPayload = {
    title: 'Biểu mẫu Giám sát Trạm Quan trắc',
    questions: [
      {
        id: 'q-site-name',
        name: 'site_name',
        type: 'text',
        label: { vi: 'Tên trạm quan trắc thực địa', en: 'Observation Site Name' },
        required: true,
        order: 1,
      },
      {
        id: 'q-facility-type',
        name: 'facility_type',
        type: 'select_one',
        choiceListName: 'facilities',
        label: { vi: 'Loại hình trạm kỹ thuật', en: 'Facility Type' },
        required: true,
        order: 2,
      },
      {
        id: 'q-site-gps',
        name: 'site_gps',
        type: 'geopoint',
        label: { vi: 'Tọa độ GPS điểm khảo sát thực địa', en: 'Site GPS Geopoint' },
        required: true,
        order: 3,
      },
      {
        id: 'q-capacity',
        name: 'capacity_kw',
        type: 'integer',
        label: { vi: 'Công suất thiết kế (kW)', en: 'Designed Capacity (kW)' },
        required: false,
        order: 4,
      }
    ],
    choiceLists: {
      facilities: [
        { name: 'solar', label: { vi: 'Trạm Năng lượng Mặt trời', en: 'Solar Station' } },
        { name: 'wind', label: { vi: 'Trạm Phong điện', en: 'Wind Turbine' } },
        { name: 'hydro', label: { vi: 'Trạm Thủy điện nhỏ', en: 'Small Hydro' } }
      ]
    },
    metadata: [
      { name: 'start', type: 'start' },
      { name: 'end', type: 'end' },
      { name: 'today', type: 'today' },
      { name: 'deviceid', type: 'deviceid' }
    ]
  };

  const formRes = await api(`/projects/${projectId}/form/`, token, {
    method: 'PUT',
    body: JSON.stringify(schemaPayload),
  });
  assert(formRes.status === 200 || formRes.status === 201, `Form update failed: ${JSON.stringify(formRes.body)}`);

  // Deploy the form
  const deployRes = await api(`/projects/${projectId}/form/deploy/`, token, {
    method: 'POST',
    body: JSON.stringify({ versionTag: 'v1.0.0' }),
  });
  assert(deployRes.status === 200 || deployRes.status === 201, `Deploy form failed: ${JSON.stringify(deployRes.body)}`);
  console.log(`✅ FormAsset deployed successfully (Version: v1.0.0).\n`);

  // Launch Playwright with Geolocation Mocked
  const testLat = 10.776889;
  const testLng = 106.700806; // District 1, Ho Chi Minh City
  const downloadsDir = path.join(process.cwd(), 'frontend', 'tests', 'downloads');
  if (!fs.existsSync(downloadsDir)) fs.mkdirSync(downloadsDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    permissions: ['geolocation'],
    geolocation: { latitude: testLat, longitude: testLng, accuracy: 8.5 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
  page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));
  page.on('response', async res => {
    if (res.status() >= 400) {
      let text = '';
      try { text = await res.text(); } catch {}
      console.log(`HTTP ${res.status()} ${res.url()}:`, text);
    }
  });

  try {
    // =========================================================================
    // SCENARIO 01 & 02: GPS MAP MARKER STABILITY, ANSWER BINDING & SUBMISSION
    // =========================================================================
    console.log('------------------------------------------------------------------------------');
    console.log(' SCENARIO 01 & 02: GPS CAPTURE, MAP STABILITY, REVIEW & SUBMISSION');
    console.log('------------------------------------------------------------------------------');

    const surveyUrl = `${WEB}/survey/${projectId}`;
    console.log(`[*] Navigating to Public Survey URL: ${surveyUrl}`);
    await page.goto(surveyUrl, { waitUntil: 'networkidle' });

    // Fill site_name
    console.log('[*] Filling Question 1: site_name...');
    const siteInput = await page.waitForSelector('#q-card-site_name input, input[type="text"]', { timeout: 8000 });
    await siteInput.fill('Trạm Quan trắc Bến Bạch Đằng');

    // Fill facility_type
    console.log('[*] Selecting Question 2: facility_type = solar...');
    await page.click('text=Trạm Năng lượng Mặt trời');

    // Capture GPS
    console.log('[*] Capturing GPS on Question 3: site_gps...');
    const gpsBtn = await page.waitForSelector('button:has-text("Lấy tọa độ GPS")', { timeout: 8000 });
    await gpsBtn.click();

    // Verify GPS coordinates display with accuracy
    console.log('[*] Verifying GPS coordinates and quality badge...');
    await page.waitForSelector('strong:has-text("10.776889")', { timeout: 8000 });
    await page.waitForSelector('strong:has-text("106.700806")', { timeout: 8000 });

    const qualityBadge = await page.$eval('span:has-text("●")', el => el.textContent.trim());
    console.log(`✅ PASS: GPS captured. Quality badge: "${qualityBadge}"`);

    // Verify Map and Pin Anchor
    console.log('[*] Checking Leaflet Map and SVG Pin Anchor...');
    await page.waitForSelector('.leaflet-container', { timeout: 8000 });
    const pin = await page.waitForSelector('.custom-leaflet-marker', { timeout: 8000 });
    assert(pin, 'Marker with .custom-leaflet-marker must exist on map');

    // Check that pin inner container does not have translate(-50%, -100%) and no CSS lag transition
    const pinStyle = await page.$eval('.custom-leaflet-marker div', el => el.getAttribute('style') || '');
    assert(!pinStyle.includes('translate(-50%, -100%)'), `Marker inner div must not have double-transform: ${pinStyle}`);
    console.log('✅ PASS: Bug 01 fixed — Pin anchor is cleanly positioned without double-transform lag.');

    // Switch to Review Screen
    console.log('[*] Opening Review Screen...');
    const reviewBtn = await page.waitForSelector('button:has-text("Rà soát")', { timeout: 8000 });
    await reviewBtn.click();

    // Verify Review Screen displays coordinates and does NOT show "Chưa trả lời"
    console.log('[*] Checking Review Screen for site_gps coordinate display...');
    await page.waitForSelector('text=Rà soát & Kiểm tra thông tin', { timeout: 8000 });

    const reviewGpsRow = await page.innerText('#review-row-site_gps');
    console.log('[*] Review Row site_gps:', reviewGpsRow);
    assert(reviewGpsRow.includes('10.776889') && reviewGpsRow.includes('106.700806'), `Review screen must display coordinates: ${reviewGpsRow}`);
    assert(!reviewGpsRow.includes('Chưa trả lời'), 'Review screen must NOT display "Chưa trả lời" for captured GPS');
    assert(!reviewGpsRow.includes('Chưa ghi nhận GPS'), 'Review screen must NOT display "Chưa ghi nhận GPS"');

    const readyBadge = await page.waitForSelector('text=Hợp lệ & Sẵn sàng gửi', { timeout: 8000 });
    assert(readyBadge, 'Review screen should show "Hợp lệ & Sẵn sàng gửi" badge');
    console.log('✅ PASS: Bug 02 fixed — Geopoint displayed with full coordinates in Review Screen, form is marked valid.');

    // Submit form
    console.log('[*] Submitting survey form...');
    const submitBtn = await page.waitForSelector('button:has-text("Xác nhận & Gửi"), button:has-text("Gửi")', { timeout: 8000 });
    const isSubmitDisabled = await submitBtn.isDisabled();
    assert(!isSubmitDisabled, 'Submit button must be enabled when required GPS is captured!');
    await submitBtn.click();

    // Wait for submission confirmation modal
    console.log('[*] Waiting for submission success screen...');
    await page.waitForSelector('text=/Gửi Phiếu Khảo Sát Thành Công/i', { timeout: 10000 });
    console.log('✅ PASS: Survey submitted successfully with real GPS payload.\n');

    // =========================================================================
    // SCENARIO 03: DYNAMIC DATA TABLE & ACCURATE GPS RENDERING
    // =========================================================================
    console.log('------------------------------------------------------------------------------');
    console.log(' SCENARIO 03: VERIFYING DYNAMIC DATA TABLE COLUMNS & GPS RENDERING');
    console.log('------------------------------------------------------------------------------');

    // Log in to dashboard
    console.log('[*] Logging into Admin Dashboard...');
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASS);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    // Navigate to Project Detail page
    console.log(`[*] Opening Project Detail: /projects/${projectId}`);
    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });

    // Click on tab "Dữ liệu"
    console.log('[*] Switching to "Dữ liệu" (Data Submissions) tab...');
    await page.click('button:has-text("Dữ liệu")');
    await page.waitForSelector('#table-submissions', { timeout: 10000 });

    // Verify table headers: must contain dynamic questions, NOT hardcoded agricultural questions
    const tableHeaders = await page.$$eval('#table-submissions thead th', ths => ths.map(th => th.textContent.trim()));
    console.log('[*] Table Headers Rendered:', tableHeaders);

    assert(tableHeaders.some(h => h.includes('Tên trạm quan trắc')), 'Table must contain dynamic column "Tên trạm quan trắc"');
    assert(tableHeaders.some(h => h.includes('Loại hình trạm')), 'Table must contain dynamic column "Loại hình trạm"');
    assert(tableHeaders.some(h => h.includes('Tọa độ GPS')), 'Table must contain dynamic column "Tọa độ GPS"');
    assert(!tableHeaders.some(h => h.includes('Chủ hộ')), 'Table must NOT contain hardcoded "Chủ hộ"');
    assert(!tableHeaders.some(h => h.includes('Đất canh tác')), 'Table must NOT contain hardcoded "Đất canh tác"');
    console.log('✅ PASS: Bug 03 fixed — Table headers are dynamically generated from project schema.');

    // Verify GPS cell values
    console.log('[*] Checking table row data values...');
    await page.waitForSelector('#table-submissions tbody tr', { timeout: 8000 });
    const rowText = await page.$eval('#table-submissions tbody tr:first-child', el => el.textContent);
    console.log('[*] First row content summary:', rowText);
    assert(rowText.includes('Trạm Quan trắc Bến Bạch Đằng'), 'Row must contain site_name value');
    assert(rowText.includes('10.7769') || rowText.includes('10.7768'), 'Row must contain formatted GPS latitude');
    assert(rowText.includes('106.7008'), 'Row must contain formatted GPS longitude');
    console.log('✅ PASS: Bug 03 fixed — Dynamic table renders accurate GPS coordinates without "—".\n');

    // =========================================================================
    // SCENARIO 04: CELERY EXPORT & VERIFIED BROWSER FILE DOWNLOAD
    // =========================================================================
    console.log('------------------------------------------------------------------------------');
    console.log(' SCENARIO 04: VERIFYING CELERY BACKGROUND EXPORT & REAL FILE DOWNLOAD');
    console.log('------------------------------------------------------------------------------');

    // Switch to tab "Tải về & Xuất"
    console.log('[*] Switching to "Tải về & Xuất" (Downloads) tab...');
    await page.click('button:has-text("Tải về & Xuất")');
    await page.waitForSelector('#format-card-csv', { timeout: 8000 });

    // Select CSV format
    console.log('[*] Selecting CSV format...');
    await page.click('#format-card-csv');

    // Click "Xuất dữ liệu ngay"
    console.log('[*] Triggering Celery Export job via #btn-start-export...');
    await page.click('#btn-start-export');

    // Wait for export completion toast and table update
    console.log('[*] Polling Celery job progress...');
    await page.waitForSelector('text=Xuất dữ liệu hoàn tất', { timeout: 20000 });
    console.log('✅ PASS: Celery background worker finished job, progress reached 100%.');

    // Click "Tải về" button on history table and capture the browser download event
    console.log('[*] Clicking "Tải về" button on completed export item...');
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await page.click('#btn-download-history-0');

    const download = await downloadPromise;
    const downloadedFilename = download.suggestedFilename();
    const targetFilePath = path.join(downloadsDir, downloadedFilename);
    await download.saveAs(targetFilePath);

    console.log(`✅ PASS: Browser download event captured! File saved to: ${targetFilePath}`);

    // Verify downloaded file size and content
    assert(fs.existsSync(targetFilePath), 'Downloaded file must exist on disk');
    const fileStats = fs.statSync(targetFilePath);
    console.log(`[*] Downloaded File Size: ${fileStats.size} bytes`);
    assert(fileStats.size > 0, `Downloaded file must not be 0 bytes! (Got: ${fileStats.size})`);

    const fileContent = fs.readFileSync(targetFilePath, 'utf-8');
    console.log('[*] Inspecting downloaded CSV content (first 250 characters):');
    console.log(fileContent.substring(0, 250));

    assert(fileContent.includes('site_name') || fileContent.includes('Trạm Quan trắc Bến Bạch Đằng'), 'CSV must contain survey data');
    assert(fileContent.includes('10.776889') || fileContent.includes('10.776'), 'CSV must contain recorded latitude');
    console.log('✅ PASS: Bug 04 fixed — Real file download verified with valid bytes and matching survey data.\n');

  } finally {
    await browser.close();
  }

  console.log('==============================================================================');
  console.log(' ALL 4 SCENARIOS PASSED WITH 100% REAL RUNTIME VERIFICATION!');
  console.log('==============================================================================');
}

runE2EAcceptance().catch((err) => {
  console.error('\n❌ E2E TEST FAILED:', err);
  process.exit(1);
});
