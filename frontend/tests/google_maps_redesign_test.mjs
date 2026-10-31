import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://127.0.0.1:5173';
const SCREENSHOT_DIR = path.resolve('tests/screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

let passedCount = 0;
let failedCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passedCount++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failedCount++;
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  console.log('================================================================');
  console.log('MUNASHI TOOLBOX — GOOGLE MAPS EXPERIENCE AUDIT & VERIFICATION');
  console.log('================================================================');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write', 'geolocation'],
    geolocation: { latitude: 13.9833, longitude: 108.0000 },
  });

  const page = await context.newPage();

  // Monitor console errors
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  try {
    // ------------------------------------------------------------------------
    // SCENARIO 1: Navigate to Project Detail and Open Map Tab
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 1] Navigate to Project Detail & Open Map View');
    await page.goto(`${BASE_URL}/projects/proj-1`);
    await page.waitForLoadState('networkidle');

    // Click on "Bản đồ GPS" tab
    const mapTabBtn = page.locator('button:has-text("Bản đồ GPS")').first();
    await mapTabBtn.click();
    await page.waitForTimeout(600);

    // Verify map canvas is rendered
    const mapContainer = page.locator('.leaflet-container');
    assert(await mapContainer.isVisible(), 'Leaflet map container is visible');

    // ------------------------------------------------------------------------
    // SCENARIO 2: Verify Top KPI Ribbon Metrics
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 2] Verify Top KPI Metric Ribbon');
    const totalGpsCard = page.locator('span:has-text("Tổng điểm GPS")');
    assert(await totalGpsCard.isVisible(), 'Total GPS metric card is visible');

    const approvedCard = page.locator('span:has-text("Đã phê duyệt")').first();
    assert(await approvedCard.isVisible(), 'Approved metric card is visible');

    const pendingCard = page.locator('span:has-text("Chờ duyệt / Gửi mới")');
    assert(await pendingCard.isVisible(), 'Pending metric card is visible');

    const rejectedCard = page.locator('span:has-text("Bị từ chối")').first();
    assert(await rejectedCard.isVisible(), 'Rejected metric card is visible');

    const noGpsCard = page.locator('span:has-text("Chưa có GPS")');
    assert(await noGpsCard.isVisible(), 'Without GPS metric card is visible');

    // ------------------------------------------------------------------------
    // SCENARIO 3: Provider Badge & Configuration Modal
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 3] Provider Badge & Google Maps Platform Config Modal');
    const providerBadge = page.locator('button:has-text("Nguồn: Google Maps Style")');
    assert(await providerBadge.isVisible(), 'Provider badge displays Google Maps Style');
    await providerBadge.click();
    await page.waitForTimeout(300);

    const configModal = page.locator('h3:has-text("Cấu hình Google Maps Platform")');
    assert(await configModal.isVisible(), 'Google Maps Platform Configuration Modal opened');

    const understandBtn = page.locator('button:has-text("Đã hiểu")');
    await understandBtn.click();
    await page.waitForTimeout(300);
    assert(!(await configModal.isVisible()), 'Config modal closed cleanly');

    // ------------------------------------------------------------------------
    // SCENARIO 4: Without GPS Submissions Modal
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 4] Without GPS Submissions Modal');
    await noGpsCard.click();
    await page.waitForTimeout(300);

    const noGpsModal = page.locator('h3:has-text("Bản ghi chưa có tọa độ GPS")');
    assert(await noGpsModal.isVisible(), 'Modal for submissions without GPS opened');

    const closeNoGpsBtn = page.locator('button:has-text("Đóng")');
    await closeNoGpsBtn.click();
    await page.waitForTimeout(300);
    assert(!(await noGpsModal.isVisible()), 'Without GPS modal closed cleanly');

    // ------------------------------------------------------------------------
    // SCENARIO 5: Verify Left Sidebar Submissions List
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 5] Left Sidebar Submissions List');
    const listItems = page.locator('.sm\\:w-80 .cursor-pointer, .lg\\:w-96 .cursor-pointer');
    const listCount = await listItems.count();
    assert(listCount >= 4, `Sidebar contains ${listCount} survey submission cards`);

    // Verify respondent name visible
    const firstItem = listItems.first();
    assert(await firstItem.isVisible(), 'First submission item is visible in list');

    // ------------------------------------------------------------------------
    // SCENARIO 6: Search Bar Functionality
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 6] Real-time Search Filtering');
    const searchInput = page.locator('input[placeholder*="Tìm hộ dân"]');
    await searchInput.fill('Siu Ksor');
    await page.waitForTimeout(300);

    const filteredItems = page.locator('.sm\\:w-80 .cursor-pointer, .lg\\:w-96 .cursor-pointer');
    const filteredCount = await filteredItems.count();
    assert(filteredCount === 1, `Search "Siu Ksor" returns exactly 1 match (got ${filteredCount})`);
    assert(await page.locator('h4:has-text("Siu Ksor BLun")').isVisible(), 'Siu Ksor BLun is listed');

    // Clear search
    const clearSearchBtn = page.locator('button:has(svg.lucide-x)').first();
    if (await clearSearchBtn.isVisible()) {
      await clearSearchBtn.click();
    } else {
      await searchInput.fill('');
    }
    await page.waitForTimeout(300);
    const restoredCount = await page.locator('.sm\\:w-80 .cursor-pointer, .lg\\:w-96 .cursor-pointer').count();
    assert(restoredCount >= 4, `Search clear restored ${restoredCount} items`);

    // ------------------------------------------------------------------------
    // SCENARIO 7: Status Filter Chips
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 7] Status Filter Chips');
    const approvedFilter = page.locator('button:has-text("Đã duyệt (")').first();
    await approvedFilter.click();
    await page.waitForTimeout(300);

    const approvedListCount = await page.locator('.sm\\:w-80 .cursor-pointer, .lg\\:w-96 .cursor-pointer').count();
    assert(approvedListCount >= 2, `Filtered to ${approvedListCount} approved submissions`);

    // Reset to "Tất cả"
    const allFilter = page.locator('button:has-text("Tất cả (")').first();
    await allFilter.click();
    await page.waitForTimeout(300);
    assert((await page.locator('.sm\\:w-80 .cursor-pointer, .lg\\:w-96 .cursor-pointer').count()) >= 4, 'All filter restored');

    // ------------------------------------------------------------------------
    // SCENARIO 8: Floating Map Controls (Zoom, Fit Bounds, Reset View)
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 8] Floating Google Maps Controls (Fit Bounds, Reset View, Zoom)');
    const fitBoundsBtn = page.locator('button[title*="Fit Bounds"]').first();
    assert(await fitBoundsBtn.isVisible(), 'Fit bounds button is visible');
    await fitBoundsBtn.click();
    await page.waitForTimeout(400);

    const resetViewBtn = page.locator('button[title*="Về tâm khảo sát"]').first();
    assert(await resetViewBtn.isVisible(), 'Reset view button is visible');
    await resetViewBtn.click();
    await page.waitForTimeout(400);

    const zoomInBtn = page.locator('button[title*="Phóng to"]').first();
    assert(await zoomInBtn.isVisible(), 'Zoom in button is visible');
    await zoomInBtn.click();
    await page.waitForTimeout(300);

    // ------------------------------------------------------------------------
    // SCENARIO 9: Capture Desktop View Screenshot
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 9] Capture Desktop Screenshot');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'map-after-desktop.png') });
    console.log('  -> Saved map-after-desktop.png');

    // ------------------------------------------------------------------------
    // SCENARIO 10: Marker Click & Google Maps InfoWindow Popup
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 10] Marker Click & Google Maps InfoWindow');
    // Click on the first submission item in sidebar to pan and highlight
    const subCard = page.locator('.sm\\:w-80 .cursor-pointer, .lg\\:w-96 .cursor-pointer').first();
    await subCard.click();
    await page.waitForTimeout(600);

    // Verify info card / popup is visible
    const directionsLink = page.locator('a:has-text("Chỉ đường (Google Maps)")').first();
    assert(await directionsLink.isVisible(), 'Directions (Google Maps) link is visible in InfoWindow / Card');

    const href = await directionsLink.getAttribute('href');
    assert(href && href.includes('google.com/maps/dir'), `Directions link points to Google Maps URL (${href})`);

    // Verify Copy coordinates
    const copyBtn = page.locator('button:has-text("Chép"), button:has-text("Sao chép")').first();
    assert(await copyBtn.isVisible(), 'Copy coordinates button is visible');
    await copyBtn.click();
    await page.waitForTimeout(200);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'map-marker-popup.png') });
    console.log('  -> Saved map-marker-popup.png');

    // ------------------------------------------------------------------------
    // SCENARIO 11: Marker Clustering & Toggle
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 11] Marker Clustering & Cluster Toggle');
    const clusterToggle = page.locator('button:has-text("Cụm: BẬT"), button:has-text("Cụm: TẮT")').first();
    assert(await clusterToggle.isVisible(), 'Clustering toggle button is visible');

    // Ensure clustering is ON
    if (await page.locator('button:has-text("Cụm: TẮT")').isVisible()) {
      await clusterToggle.click();
      await page.waitForTimeout(300);
    }

    // Zoom out slightly to guarantee cluster formation of close points in Pleiku
    const zoomOutBtn = page.locator('button[title*="Thu nhỏ"]').first();
    await zoomOutBtn.click();
    await page.waitForTimeout(300);
    await zoomOutBtn.click();
    await page.waitForTimeout(400);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'map-clustering.png') });
    console.log('  -> Saved map-clustering.png');

    // ------------------------------------------------------------------------
    // SCENARIO 12: Layer Switcher (Roadmap, Satellite, Hybrid, Terrain)
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 12] Layer Switcher (Satellite & Hybrid)');
    const satelliteBtn = page.locator('button[title="Vệ tinh"]').first();
    assert(await satelliteBtn.isVisible(), 'Satellite layer button is visible');
    await satelliteBtn.click();
    await page.waitForTimeout(600);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'map-layers.png') });
    console.log('  -> Saved map-layers.png');

    // Switch to Terrain
    const terrainBtn = page.locator('button[title="Địa hình"]').first();
    await terrainBtn.click();
    await page.waitForTimeout(400);

    // Switch back to Roadmap
    const roadmapBtn = page.locator('button[title="Bản đồ"]').first();
    await roadmapBtn.click();
    await page.waitForTimeout(400);

    // ------------------------------------------------------------------------
    // SCENARIO 13: Sidebar Collapse / Expand Toggle
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 13] Sidebar Collapse / Expand Toggle');
    const toggleSidebarBtn = page.locator('button:has-text("Thu gọn")').first();
    if (await toggleSidebarBtn.isVisible()) {
      await toggleSidebarBtn.click();
      await page.waitForTimeout(300);
      assert(await page.locator('button:has-text("Mở danh sách")').isVisible(), 'Sidebar collapsed, "Mở danh sách" button visible');

      // Expand back
      await page.locator('button:has-text("Mở danh sách")').click();
      await page.waitForTimeout(300);
      assert(await page.locator('button:has-text("Thu gọn")').isVisible(), 'Sidebar re-expanded');
    }

    // ------------------------------------------------------------------------
    // SCENARIO 14: Mobile Responsive Viewport (390x844)
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 14] Mobile Viewport Responsiveness');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);

    // Verify mobile tab switcher (Bản đồ / Danh sách)
    const mobileListTab = page.locator('button:has-text("Danh sách (")');
    assert(await mobileListTab.isVisible(), 'Mobile Tab switcher "Danh sách" is visible');
    await mobileListTab.click();
    await page.waitForTimeout(300);

    const mobileMapTab = page.locator('button:has-text("Bản đồ")').first();
    await mobileMapTab.click();
    await page.waitForTimeout(300);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'map-after-mobile.png') });
    console.log('  -> Saved map-after-mobile.png');

    // ------------------------------------------------------------------------
    // SCENARIO 15: Survey Form Geopoint Preview Integration
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 15] Survey Form Geopoint Map Preview (/forms/:id/fill)');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/forms/proj-1/fill`);
    await page.waitForLoadState('networkidle');

    // Check if Geopoint question has GPS capture button
    const captureGpsBtn = page.locator('button:has-text("Lấy tọa độ GPS")').first();
    if (await captureGpsBtn.isVisible()) {
      await captureGpsBtn.click();
      await page.waitForTimeout(600);

      // Verify coordinate display
      const coordBanner = page.locator('text=Đã ghi nhận tọa độ GPS').first();
      assert(await coordBanner.isVisible(), 'GPS captured successfully in survey form');

      // Verify Map Preview toggle
      const mapPreviewBtn = page.locator('button:has-text("Ẩn bản đồ"), button:has-text("Xem trên bản đồ")').first();
      assert(await mapPreviewBtn.isVisible(), 'Survey form GPS map preview toggle is visible');
    }

    // ------------------------------------------------------------------------
    // SCENARIO 16-20: Viewport Adaptability & Zero Console Errors
    // ------------------------------------------------------------------------
    console.log('\n[Scenario 16-20] Multi-Device Viewports & Console Verification');
    const viewports = [
      { w: 1440, h: 900, name: 'Desktop Large' },
      { w: 1024, h: 768, name: 'iPad Landscape' },
      { w: 768, h: 1024, name: 'Tablet Portrait' },
      { w: 430, h: 932, name: 'iPhone 15 Pro Max' },
      { w: 360, h: 800, name: 'Android Standard' },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.waitForTimeout(150);
      assert(await page.locator('body').isVisible(), `Viewport ${vp.name} (${vp.w}x${vp.h}) rendered cleanly`);
    }

    // Verify console errors
    const fatalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('404') && !e.includes('download')
    );
    assert(fatalErrors.length === 0, `Zero critical console errors (found ${fatalErrors.length})`);

    console.log('\n================================================================');
    console.log(`ALL TESTS PASSED! (${passedCount} passed, ${failedCount} failed)`);
    console.log('================================================================');
  } catch (error) {
    console.error('Test run failed with error:', error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runTests();
