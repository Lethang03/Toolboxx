import { chromium } from 'playwright';

async function runTests() {
  console.log('================================================================');
  console.log('🚀 MUNASHI TOOLBOX — FREE MAP PROVIDER MIGRATION & GIS TEST SUITE');
  console.log('================================================================\n');

  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader']
  });

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      throw new Error(`Test failed: ${message}`);
    }
  }

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write', 'geolocation'],
    geolocation: { latitude: 13.9833, longitude: 108.0000 }
  });
  const page = await context.newPage();

  // Track network requests to verify tile providers
  const tileRequests = [];
  const unauthorizedRequests = [];
  page.on('request', (req) => {
    const url = req.url();
    if (url.includes('cartocdn.com')) {
      unauthorizedRequests.push(url);
    }
    if (url.includes('openfreemap.org') || url.includes('arcgisonline.com') || url.includes('openstreetmap.org')) {
      tileRequests.push(url);
    }
  });

  try {
    // -------------------------------------------------------------------------
    // STEP 0: Authentication
    // -------------------------------------------------------------------------
    console.log('--- Step 0: User Authentication ---');
    await page.goto('http://127.0.0.1:5173/login');
    await page.waitForLoadState('networkidle');

    await page.locator('#input-email, input[type="email"], input[name="email"]').first().fill('admin@munashi.org');
    await page.locator('#input-password, input[type="password"], input[name="password"]').first().fill('Admin@123456');
    await page.locator('button[type="submit"]').click();

    await page.waitForURL('**/dashboard', { timeout: 8000 });
    assert(page.url().includes('/dashboard'), 'Logged in successfully, arrived at /dashboard');

    // -------------------------------------------------------------------------
    // TEST 1: Navigation to Project Map View
    // -------------------------------------------------------------------------
    console.log('\n--- Test 1: Navigation and Page Load ---');
    await page.goto('http://127.0.0.1:5173/projects/proj-1');
    await page.waitForLoadState('networkidle');

    // Click on "Bản đồ GPS" tab
    const mapTabBtn = page.locator('#project-tab-map, button:has-text("Bản đồ")').first();
    await mapTabBtn.waitFor({ state: 'visible', timeout: 5000 });
    await mapTabBtn.click();
    await page.waitForTimeout(1500);

    assert(await page.locator('.maplibregl-canvas').isVisible(), 'MapLibre GL JS canvas is rendered and active');

    // -------------------------------------------------------------------------
    // TEST 2: Zero CARTO & Zero "API KEY REQUIRED" Watermark
    // -------------------------------------------------------------------------
    console.log('\n--- Test 2: Watermark & Unauthorized Provider Audit ---');
    const bodyText = await page.evaluate(() => document.body.innerText);
    const hasWatermarkText = bodyText.includes('API KEY REQUIRED') || bodyText.includes('api key required');
    assert(!hasWatermarkText, 'DOM does NOT contain "API KEY REQUIRED" watermark text');

    assert(unauthorizedRequests.length === 0, `Zero network requests to CARTO (cartocdn.com). Detected: ${unauthorizedRequests.length}`);

    // Wait for vector tiles to load
    await page.waitForTimeout(1000);
    assert(tileRequests.length > 0, `Map successfully requested tiles from legal free providers (OpenFreeMap/Esri/OSM). Total requests: ${tileRequests.length}`);

    // Check OpenFreeMap attribution
    const attributionText = await page.locator('.maplibregl-ctrl-attrib').innerText().catch(() => '');
    assert(attributionText.includes('OpenFreeMap') || attributionText.includes('Munashi GIS'), `Legal attribution is displayed: "${attributionText}"`);

    // -------------------------------------------------------------------------
    // TEST 3: Dynamic Centering & Auto fitBounds
    // -------------------------------------------------------------------------
    console.log('\n--- Test 3: Dynamic Centering & Marker Rendering ---');

    // Wait a brief moment for markers to attach
    await page.waitForTimeout(1000);

    const debugInfo = await page.evaluate(() => {
      return {
        customMarkers: document.querySelectorAll('.custom-maplibre-marker').length,
        pinMarkers: document.querySelectorAll('.custom-pin-marker').length,
        clusterMarkers: document.querySelectorAll('.custom-cluster-marker').length,
        sidebarCards: document.querySelectorAll('.cursor-pointer h4').length,
        kpiTotalGps: document.querySelector('.text-xl')?.innerText,
      };
    });
    console.log('  [Debug Info from Page]:', debugInfo);

    const markers = await page.locator('.custom-pin-marker, .custom-cluster-marker').all();
    assert(markers.length > 0, `Map rendered ${markers.length} survey markers/clusters`);

    // Verify area header is not hardcoded incorrectly
    const areaHeader = await page.locator('text=Khu vực khảo sát:').first().innerText();
    assert(areaHeader.length > 15, `Dynamic survey area header rendered: "${areaHeader}"`);

    // -------------------------------------------------------------------------
    // TEST 4: Single Active Popup Bug Fix
    // -------------------------------------------------------------------------
    console.log('\n--- Test 4: Single Active Popup Verification (Anti-Clutter Bug Fix) ---');
    
    // Select first submission item from sidebar list to open popup
    const firstSubItem = page.locator('.bg-slate-50\\/50 .cursor-pointer').first();
    await firstSubItem.click();
    await page.waitForTimeout(500);

    // Verify exactly ONE popup is open
    let popups = await page.locator('.maplibregl-popup').all();
    assert(popups.length === 1, `Exactly 1 popup visible after selecting first submission. Count: ${popups.length}`);

    // Select second submission item from sidebar
    const secondSubItem = page.locator('.bg-slate-50\\/50 .cursor-pointer').nth(1);
    await secondSubItem.click();
    await page.waitForTimeout(500);

    // Verify STILL exactly ONE popup is open (the previous one was auto-closed)
    popups = await page.locator('.maplibregl-popup').all();
    assert(popups.length === 1, `Strictly 1 popup visible after selecting second submission (previous popup auto-closed). Count: ${popups.length}`);

    // -------------------------------------------------------------------------
    // TEST 5: Official Google Maps Directions Link & Copy Coordinates
    // -------------------------------------------------------------------------
    console.log('\n--- Test 5: Google Maps Directions & GIS Actions ---');
    const directionsLink = page.locator('.maplibregl-popup a:has-text("Chỉ đường (Google Maps)")');
    assert(await directionsLink.isVisible(), 'Google Maps Directions button is visible in single popup');

    const href = await directionsLink.getAttribute('href');
    assert(href.startsWith('https://www.google.com/maps/dir/?api=1&destination='), `Directions link format is valid: ${href}`);
    assert(href.includes(',') && !href.includes('undefined'), 'Directions link has valid latitude,longitude coordinates');
    assert(await directionsLink.getAttribute('target') === '_blank', 'Directions link opens in new tab (target="_blank")');

    // Test copy coordinate button
    const copyBtn = page.locator('.maplibregl-popup button#single-copy-coord-btn');
    await copyBtn.click();
    await page.waitForTimeout(300);
    const copyBtnText = await copyBtn.innerText();
    assert(copyBtnText.includes('Đã chép'), `Copy button provides active feedback: "${copyBtnText}"`);

    // Close the popup via close button
    const closeBtn = page.locator('.maplibregl-popup-close-button');
    await closeBtn.click({ force: true });
    await page.waitForTimeout(300);
    popups = await page.locator('.maplibregl-popup').all();
    assert(popups.length === 0, `Popup closes cleanly when X is clicked. Remaining: ${popups.length}`);

    // -------------------------------------------------------------------------
    // TEST 6: Layer Switcher (Roadmap, Satellite, Hybrid, Bright, Positron)
    // -------------------------------------------------------------------------
    console.log('\n--- Test 6: Layer Switcher (Vector & Satellite) ---');
    const satelliteBtn = page.locator('button[title="Vệ tinh"]');
    await satelliteBtn.click();
    await page.waitForTimeout(800);
    assert(await satelliteBtn.getAttribute('class').then(c => c.includes('bg-primary-600')), 'Satellite layer activated');

    const hybridBtn = page.locator('button[title="Hỗn hợp"]');
    await hybridBtn.click();
    await page.waitForTimeout(800);
    assert(await hybridBtn.getAttribute('class').then(c => c.includes('bg-primary-600')), 'Hybrid layer activated');

    const brightBtn = page.locator('button[title="Chi tiết"]');
    await brightBtn.click();
    await page.waitForTimeout(800);
    assert(await brightBtn.getAttribute('class').then(c => c.includes('bg-primary-600')), 'Bright detail layer activated');

    const roadmapBtn = page.locator('button[title="Bản đồ"]');
    await roadmapBtn.click();
    await page.waitForTimeout(800);
    assert(await roadmapBtn.getAttribute('class').then(c => c.includes('bg-primary-600')), 'Roadmap (Liberty) layer reactivated');

    // -------------------------------------------------------------------------
    // TEST 7: Search and Status Filters
    // -------------------------------------------------------------------------
    console.log('\n--- Test 7: Real-time Search & Filter Synchronization ---');
    const searchInput = page.locator('input[placeholder*="Tìm hộ dân"]');
    await searchInput.fill('Đỗ');
    await page.waitForTimeout(300);
    const filteredCountText = await page.locator('text=Hiển thị').first().innerText();
    assert(filteredCountText.includes('điểm tọa độ'), `Search filtered points count updated: "${filteredCountText}"`);

    // Reset search
    await searchInput.fill('');
    await page.waitForTimeout(300);

    // Filter pill: Đã duyệt
    const approvedPill = page.locator('button:has-text("Đã duyệt")');
    await approvedPill.click();
    await page.waitForTimeout(300);
    assert(await approvedPill.getAttribute('class').then(c => c.includes('bg-slate-900')), 'Status filter "Đã duyệt" is selected');

    // Restore "Tất cả"
    const allPill = page.locator('.flex.items-center.gap-1 button:has-text("Tất cả")').first();
    await allPill.click();
    await page.waitForTimeout(300);

    // -------------------------------------------------------------------------
    // TEST 8: Mobile Viewport Experience (Bottom Sheet & Touch Friendly)
    // -------------------------------------------------------------------------
    console.log('\n--- Test 8: Mobile Responsive & Bottom Sheet Drawer ---');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);

    // In mobile, switch to List tab and click a submission
    const mobileListTab = page.locator('button:has-text("Danh sách")').first();
    if (await mobileListTab.isVisible()) {
      await mobileListTab.click();
      await page.waitForTimeout(300);
    }

    const mobileSubItem = page.locator('.cursor-pointer h4').first();
    await mobileSubItem.click();
    await page.waitForTimeout(500);

    // Verify Mobile Bottom Sheet is visible
    const bottomSheet = page.locator('.animate-slide-up');
    assert(await bottomSheet.isVisible(), 'Mobile Bottom Sheet drawer slides up smoothly on screen < 768px');

    const mobileDirections = bottomSheet.locator('a:has-text("Chỉ đường (Google Maps)")');
    assert(await mobileDirections.isVisible(), 'Mobile Bottom Sheet contains thumb-friendly Google Maps Directions CTA');

    // Close bottom sheet
    const mobileCloseBtn = bottomSheet.locator('button').first();
    await mobileCloseBtn.click();
    await page.waitForTimeout(300);
    assert(!await bottomSheet.isVisible(), 'Mobile Bottom Sheet dismisses cleanly without cluttering map');

    // -------------------------------------------------------------------------
    // TEST 9: Provider Architecture Modal
    // -------------------------------------------------------------------------
    console.log('\n--- Test 9: OpenFreeMap Architecture Modal ---');
    await page.setViewportSize({ width: 1440, height: 900 });
    const providerBadge = page.locator('button:has-text("OpenFreeMap")');
    await providerBadge.click();
    await page.waitForTimeout(300);

    const modalTitle = page.locator('text=Kiến trúc Bản đồ Nền OpenFreeMap');
    assert(await modalTitle.isVisible(), 'OpenFreeMap architecture modal opens with detailed specs');
    
    const understandBtn = page.locator('button:has-text("Đã hiểu")');
    await understandBtn.click();
    await page.waitForTimeout(300);
    assert(!await modalTitle.isVisible(), 'Architecture modal closes cleanly');

    console.log(`\n🎉 ALL TESTS PASSED! (${passed}/${total})`);
  } catch (err) {
    console.error('\n❌ Test Suite encountered an error:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runTests();
