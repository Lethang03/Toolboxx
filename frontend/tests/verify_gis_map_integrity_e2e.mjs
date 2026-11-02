import { chromium } from 'playwright';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const WEB = 'http://localhost';
const testEmail = 'lethang1712@munashi.org';
const testPass = 'MunashiPass2026!';
const projectId = 'prj-c6c2e5eb6cdc'; // Ho tro phat trien nong
const facilityProjectId = 'prj-8aca3fd048c1'; // Khảo sát Hạ tầng & GPS Thực địa

const screenshotDir = path.resolve('frontend/tests/screenshots');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

async function runGisMapIntegrityE2E() {
  console.log('================================================================');
  console.log(' MUNASHI TOOLBOX - GIS MAP DATA INTEGRITY & DYNAMIC POPUP E2E');
  console.log('================================================================');

  // Ensure test user has password set & is active
  execSync(
    `docker exec -i munashi-backend python manage.py shell -c "from apps.authentication.models import User; u = User.objects.get(email='${testEmail}'); u.set_password('${testPass}'); u.is_active=True; u.save()"`
  );

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  page.on('console', (msg) => {
    const text = msg.text();
    if (msg.type() === 'error' && !text.includes('Failed to load resource')) {
      console.log(`[BROWSER CONSOLE ERROR]:`, text);
    }
  });

  const testResults = [];

  function recordResult(testNum, testName, passed, details = '') {
    testResults.push({ testNum, testName, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`\n[TEST ${testNum}] ${mark} - ${testName}`);
    if (details) console.log(`   Details: ${details}`);
  }

  try {
    // --------------------------------------------------------------------------
    // TEST 1: LOGIN & MAP TAB NAVIGATION
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 1: Login & Navigation to Map Tab ---');
    await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', testEmail);
    await page.fill('input[type="password"]', testPass);
    await page.click('#btn-login-submit');
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Click Map Tab
    const mapTab = page.locator('button:has-text("Bản đồ GPS"), [role="tab"]:has-text("Bản đồ GPS")').first();
    await mapTab.click();
    await page.waitForTimeout(2000);

    const canvasExists = await page.locator('.maplibregl-canvas').count();
    const mapTabActive = canvasExists > 0;
    recordResult(
      1,
      'Login & Navigation to GIS Map Tab',
      mapTabActive,
      `MapLibre GL Canvas rendered successfully: ${canvasExists > 0}`
    );
    await page.screenshot({ path: path.join(screenshotDir, 'gis_01_map_loaded.png') });

    // --------------------------------------------------------------------------
    // TEST 2: SIDEBAR SUBMISSIONS DATA INTEGRITY (NO HARDCODED AGRICULTURE DATA)
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 2: Sidebar Dynamic Submissions Integrity ---');
    await page.waitForSelector('[data-testid^="sub-item-"]', { timeout: 10000 });
    const items = await page.locator('[data-testid^="sub-item-"]').allInnerTexts();
    const itemCount = items.length;
    const sidebarText = items.join('\n');

    const hasTranThiMai = sidebarText.includes('Trần Thị Mai');
    const hasNguyenVanAn = sidebarText.includes('Nguyễn Văn An');
    const hasTranVanBinh = sidebarText.includes('Trần Văn Bình');
    const hasLeThang = sidebarText.includes('Lê Thắng');

    // Negative assertions: NO speculative mock agriculture strings
    const hasMockCrops = sidebarText.includes('Cà phê, Tiêu');
    const hasMockWater = sidebarText.includes('Giếng khoan / Suối');
    const hasFakeDefaultTitle = sidebarText.includes('Hộ dân khảo sát');

    const test2Passed =
      itemCount === 2 &&
      hasTranThiMai &&
      hasNguyenVanAn &&
      hasTranVanBinh &&
      hasLeThang &&
      !hasMockCrops &&
      !hasMockWater &&
      !hasFakeDefaultTitle;

    recordResult(
      2,
      'Sidebar Dynamic Submissions Integrity (Zero Mock Agriculture)',
      test2Passed,
      `Items: ${itemCount}, Real Names: ${hasTranThiMai && hasNguyenVanAn}, Real Surveyors: ${hasTranVanBinh && hasLeThang}, Mock Crops Absent: ${!hasMockCrops}, Mock Water Absent: ${!hasMockWater}`
    );
    await page.screenshot({ path: path.join(screenshotDir, 'gis_02_sidebar_dynamic.png') });

    // --------------------------------------------------------------------------
    // TEST 3: MARKER 1 DYNAMIC POPUP VERIFICATION (Trần Thị Mai)
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 3: Marker 1 Dynamic Popup Verification (Trần Thị Mai) ---');
    // Click on Tran Thi Mai's item in the sidebar to focus and open popup
    const item1 = page.locator('[data-testid^="sub-item-"]:has-text("Trần Thị Mai")').first();
    await item1.click();
    await page.waitForTimeout(1500);

    const popupLocator = page.locator('.google-maps-popup-card');
    await popupLocator.waitFor({ timeout: 5000 });
    const popup1Text = await popupLocator.innerText();

    const p1TitleOk = popup1Text.includes('Trần Thị Mai');
    const p1StatusOk = popup1Text.includes('Chờ duyệt');
    const p1SurveyorOk = popup1Text.includes('Trần Văn Bình');
    const p1GpsOk = popup1Text.includes('10.82310') && popup1Text.includes('106.62970');
    // Real dynamic answers from schema
    const p1DynamicAnswers =
      popup1Text.includes('Tây Nguyên') ||
      popup1Text.includes('Vùng núi') ||
      popup1Text.includes('Đang thuê') ||
      popup1Text.includes('12.000.000');
    // Zero mock data
    const p1NoMockCrops = !popup1Text.includes('Cà phê, Tiêu');
    const p1NoMockWater = !popup1Text.includes('Giếng khoan / Suối');

    const test3Passed =
      p1TitleOk && p1StatusOk && p1SurveyorOk && p1GpsOk && p1DynamicAnswers && p1NoMockCrops && p1NoMockWater;

    recordResult(
      3,
      'Marker 1 Dynamic Popup (Trần Thị Mai - Real Data & Choice Labels)',
      test3Passed,
      `Title: ${p1TitleOk}, Surveyor: ${p1SurveyorOk}, GPS: ${p1GpsOk}, Dynamic Answers: ${p1DynamicAnswers}, Zero Mock Crops: ${p1NoMockCrops}`
    );
    await page.screenshot({ path: path.join(screenshotDir, 'gis_03_popup_sub1.png') });

    // --------------------------------------------------------------------------
    // TEST 4: MARKER 2 DYNAMIC POPUP & MULTI-MARKER ISOLATION (Nguyễn Văn An)
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 4: Marker 2 Dynamic Popup & Multi-Marker Isolation ---');
    const item2 = page.locator('[data-testid^="sub-item-"]:has-text("Nguyễn Văn An")').first();
    await item2.click();
    await page.waitForTimeout(1500);

    const popup2Text = await popupLocator.innerText();

    const p2TitleOk = popup2Text.includes('Nguyễn Văn An');
    const p2StatusOk = popup2Text.includes('Đã phê duyệt');
    const p2SurveyorOk = popup2Text.includes('Lê Thắng');
    const p2GpsOk = popup2Text.includes('10.77690') && popup2Text.includes('106.70090');
    const p2DynamicAnswers =
      popup2Text.includes('Miền Trung') ||
      popup2Text.includes('Nông thôn') ||
      popup2Text.includes('Nhà sở hữu') ||
      popup2Text.includes('15.000.000');

    // Data isolation check: popup 2 must NOT contain sub 1 data (Trần Thị Mai / Trần Văn Bình)
    const p2NoLeak = !popup2Text.includes('Trần Thị Mai') && !popup2Text.includes('Trần Văn Bình');

    const test4Passed = p2TitleOk && p2StatusOk && p2SurveyorOk && p2GpsOk && p2DynamicAnswers && p2NoLeak;

    recordResult(
      4,
      'Marker 2 Dynamic Popup & Multi-Marker Data Isolation',
      test4Passed,
      `Title: ${p2TitleOk}, Surveyor: ${p2SurveyorOk}, GPS: ${p2GpsOk}, Isolated (No Leak): ${p2NoLeak}`
    );
    await page.screenshot({ path: path.join(screenshotDir, 'gis_04_popup_sub2.png') });

    // --------------------------------------------------------------------------
    // TEST 5: COPY COORDINATES & GOOGLE MAPS DIRECTIONS
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 5: Copy Coordinates & Google Maps Link ---');
    const copyBtn = page.locator('#single-copy-coord-btn');
    await copyBtn.click();
    await page.waitForTimeout(500);
    const copyBtnText = await copyBtn.innerText();
    const copyOk = copyBtnText.includes('Đã chép');

    const directionsLink = page.locator('a:has-text("Chỉ đường")').first();
    const directionsHref = await directionsLink.getAttribute('href');
    const directionsOk =
      directionsHref.includes('https://www.google.com/maps/dir/') &&
      directionsHref.includes('10.7769') &&
      directionsHref.includes('106.7009');

    const test5Passed = copyOk && directionsOk;
    recordResult(
      5,
      'Copy GPS Coordinates & Directions External URL',
      test5Passed,
      `Copy Button: "${copyBtnText}", Directions Href: "${directionsHref}"`
    );

    // --------------------------------------------------------------------------
    // TEST 6: DYNAMIC SEARCH ON REAL FIELDS (HEAD NAME, SURVEYOR, CODE)
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 6: Dynamic Real Fields Search ---');
    const searchInput = page.locator('input[placeholder*="Tìm hộ dân, ĐTV"]');

    // 6a. Search by Head Name
    await searchInput.fill('Trần Thị Mai');
    await page.waitForTimeout(500);
    let visibleCount = await page.locator('[data-testid^="sub-item-"]').count();
    const search1Ok = visibleCount === 1;

    // 6b. Search by Surveyor Name
    await searchInput.fill('Lê Thắng');
    await page.waitForTimeout(500);
    visibleCount = await page.locator('[data-testid^="sub-item-"]').count();
    const search2Ok = visibleCount === 1;

    // 6c. Search by Household Code
    await searchInput.fill('HND-002');
    await page.waitForTimeout(500);
    visibleCount = await page.locator('[data-testid^="sub-item-"]').count();
    const search3Ok = visibleCount === 1;

    // Clear search
    await searchInput.fill('');
    await page.waitForTimeout(500);
    visibleCount = await page.locator('[data-testid^="sub-item-"]').count();
    const clearOk = visibleCount === 2;

    const test6Passed = search1Ok && search2Ok && search3Ok && clearOk;
    recordResult(
      6,
      'Dynamic Search Filter Across Dynamic Real Fields & Submitter',
      test6Passed,
      `By Name: ${search1Ok}, By Surveyor: ${search2Ok}, By Code: ${search3Ok}, Reset: ${clearOk}`
    );

    // --------------------------------------------------------------------------
    // TEST 7: STATUS PILL FILTERS
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 7: Validation Status Filters ---');
    // Click 'Đã duyệt'
    await page.locator('button:has-text("Đã duyệt")').first().click();
    await page.waitForTimeout(500);
    let countApproved = await page.locator('[data-testid^="sub-item-"]').count();

    // Click 'Chờ duyệt'
    await page.locator('button:has-text("Chờ duyệt")').first().click();
    await page.waitForTimeout(500);
    let countSubmitted = await page.locator('[data-testid^="sub-item-"]').count();

    // Click 'Từ chối'
    await page.locator('button:has-text("Từ chối")').first().click();
    await page.waitForTimeout(500);
    let countRejected = await page.locator('[data-testid^="sub-item-"]').count();
    const emptyStateShown = await page.locator('text=Không tìm thấy điểm tọa độ phù hợp').isVisible();

    // Reset to 'Tất cả'
    await page.locator('button:has-text("Tất cả")').first().click();
    await page.waitForTimeout(500);
    let countAll = await page.locator('[data-testid^="sub-item-"]').count();

    const test7Passed =
      countApproved === 1 && countSubmitted === 1 && countRejected === 0 && emptyStateShown && countAll === 2;

    recordResult(
      7,
      'Validation Status Filters & Empty State',
      test7Passed,
      `Approved: ${countApproved}, Submitted: ${countSubmitted}, Rejected: ${countRejected} (Empty State: ${emptyStateShown}), All: ${countAll}`
    );

    // --------------------------------------------------------------------------
    // TEST 8: MAP STYLE SWITCHER (Roadmap, Satellite, Hybrid)
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 8: Map Style Switcher ---');
    // Switch to Satellite
    const satBtn = page.locator('#btn-layer-satellite');
    await satBtn.click({ force: true });
    await page.waitForTimeout(2000);
    const canvasAfterSat = await page.locator('.maplibregl-canvas').isVisible();

    // Switch back to Roadmap
    const roadmapBtn = page.locator('#btn-layer-roadmap');
    await roadmapBtn.click({ force: true });
    await page.waitForTimeout(2000);
    const canvasAfterRoadmap = await page.locator('.maplibregl-canvas').isVisible();

    const test8Passed = canvasAfterSat && canvasAfterRoadmap;
    recordResult(
      8,
      'Map Style Switcher (OpenFreeMap Vector & Esri World Imagery)',
      test8Passed,
      `Satellite active: ${canvasAfterSat}, Roadmap active: ${canvasAfterRoadmap}`
    );

    // --------------------------------------------------------------------------
    // TEST 9: CROSS-PROJECT FORM DYNAMIC SCHEMA (Khảo sát Hạ tầng & GPS)
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 9: Cross-Project Form Dynamic Schema Isolation ---');
    await page.goto(`${WEB}/projects/${facilityProjectId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const facilityMapTab = page.locator('button:has-text("Bản đồ GPS"), [role="tab"]:has-text("Bản đồ GPS")').first();
    await facilityMapTab.click();
    await page.waitForTimeout(2500);

    const facilityItems = await page.locator('[data-testid^="sub-item-"]').allInnerTexts();
    const facilitySidebar = facilityItems.join('\n');
    const hasSiteName = facilitySidebar.includes('Trạm Quan trắc Bến Bạch Đằng');
    // Should NOT have agriculture or household fields from the other project
    const noHouseholdData = !facilitySidebar.includes('Trần Thị Mai') && !facilitySidebar.includes('Nguyễn Văn An');
    const noHouseholdFields = !facilitySidebar.includes('Hộ dân') && !facilitySidebar.includes('Cây trồng');

    const test9Passed = hasSiteName && noHouseholdData && noHouseholdFields;
    recordResult(
      9,
      'Cross-Project Schema Dynamic Adaptation (Facility Survey)',
      test9Passed,
      `Facility Site Present: ${hasSiteName}, No Cross-Project Leakage: ${noHouseholdData && noHouseholdFields}`
    );
    await page.screenshot({ path: path.join(screenshotDir, 'gis_09_facility_project.png') });

    // --------------------------------------------------------------------------
    // TEST 10: MOBILE RESPONSIVE BOTTOM SHEET (375x667 Viewport)
    // --------------------------------------------------------------------------
    console.log('\n--- Running Test 10: Mobile Responsive Viewport & Bottom Sheet ---');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${WEB}/projects/${projectId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Mobile tabs
    const mobileMapTab = page.locator('button:has-text("Bản đồ GPS"), [role="tab"]:has-text("Bản đồ GPS")').first();
    await mobileMapTab.click();
    await page.waitForTimeout(2000);

    // Switch to List tab on mobile
    const listTabBtn = page.locator('button:has-text("Danh sách")').first();
    await listTabBtn.click();
    await page.waitForTimeout(1000);

    // Click on Tran Thi Mai item
    const mobileSubItem = page.locator('[data-testid^="sub-item-"]:has-text("Trần Thị Mai")').first();
    await mobileSubItem.click();
    await page.waitForTimeout(1500);

    // Check slide-up bottom sheet is visible with dynamic title
    const bottomSheet = page.locator('.animate-slide-up');
    const sheetVisible = await bottomSheet.isVisible();
    const sheetText = sheetVisible ? await bottomSheet.innerText() : '';
    const sheetTitleOk = sheetText.includes('Trần Thị Mai');
    const sheetSurveyorOk = sheetText.includes('Trần Văn Bình');

    const test10Passed = sheetVisible && sheetTitleOk && sheetSurveyorOk;
    recordResult(
      10,
      'Mobile Responsive Viewport & Slide-up Bottom Sheet',
      test10Passed,
      `Sheet Visible: ${sheetVisible}, Title: ${sheetTitleOk}, Surveyor: ${sheetSurveyorOk}`
    );
    await page.screenshot({ path: path.join(screenshotDir, 'gis_10_mobile_bottom_sheet.png') });

  } catch (err) {
    console.error('\n❌ UNEXPECTED ERROR DURING E2E TESTING:', err);
    recordResult(99, 'Unexpected Fatal Error', false, err.message);
  } finally {
    await browser.close();
  }

  console.log('\n================================================================');
  console.log(' FINAL TEST RESULTS SUMMARY:');
  console.log('================================================================');
  let passCount = 0;
  testResults.forEach((r) => {
    if (r.passed) passCount++;
    console.log(`[TEST ${r.testNum}] ${r.passed ? 'PASS' : 'FAIL'} - ${r.testName}`);
  });
  console.log(`\nTOTAL: ${passCount}/${testResults.length} tests passed.`);

  if (passCount === testResults.length && testResults.length >= 10) {
    console.log('\n🎉 ALL 10 GIS MAP INTEGRITY E2E TESTS PASSED SUCCESSFULLY!');
    process.exit(0);
  } else {
    console.error('\n❌ SOME E2E TESTS FAILED.');
    process.exit(1);
  }
}

runGisMapIntegrityE2E();

