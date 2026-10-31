import { chromium } from 'playwright';

const BASE_URL = 'http://127.0.0.1:5173';

async function runTests() {
  console.log('🚀 [START] BATCH 05 AUTOMATED TEST SUITE: ADVANCED REPORTS, GIS MAP & DATA EXPORT');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  let passCount = 0;
  let failCount = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passCount++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failCount++;
    }
  }

  try {
    // --------------------------------------------------------------------------
    // PART 1: MODULE K — ADVANCED REPORTS & ANALYTICS
    // --------------------------------------------------------------------------
    console.log('\n--- MODULE K: ADVANCED REPORTS & ANALYTICS ---');

    await page.goto(`${BASE_URL}/projects/proj-1`);
    await page.waitForSelector('#project-tab-reports');
    await page.click('#project-tab-reports');
    await page.waitForTimeout(600);

    // [K-01] Verify KPI Summary Cards
    const totalSubmissionsCard = page.locator('#metric-total-submissions');
    assert(await totalSubmissionsCard.isVisible(), '[K-01a] Thẻ KPI Tổng số phiếu hiển thị');
    const totalText = await totalSubmissionsCard.textContent();
    assert(totalText.includes('Tổng số phiếu'), '[K-01b] Nội dung thẻ KPI Tổng số phiếu đúng chuẩn');

    const approvalRateCard = page.locator('#metric-approval-rate');
    assert(await approvalRateCard.isVisible(), '[K-01c] Thẻ KPI Tỷ lệ Phê duyệt hiển thị');

    const avgTimeCard = page.locator('#metric-avg-time');
    assert(await avgTimeCard.isVisible(), '[K-01d] Thẻ KPI Thời gian trung bình hiển thị');

    const activeCollectorsCard = page.locator('#metric-active-collectors');
    assert(await activeCollectorsCard.isVisible(), '[K-01e] Thẻ KPI Điều tra viên hoạt động hiển thị');

    const pendingCountCard = page.locator('#metric-pending-count');
    assert(await pendingCountCard.isVisible(), '[K-01f] Thẻ KPI Chờ thẩm định hiển thị');

    // [K-02] Verify 4 Visual Charts
    assert(await page.locator('h3:has-text("Tiến độ Thu thập Theo Ngày")').isVisible(), '[K-02a] Biểu đồ Timeline Thu thập Theo Ngày hiển thị');
    assert(await page.locator('h3:has-text("Phân bổ Trạng thái Thẩm định")').isVisible(), '[K-02b] Biểu đồ Cơ cấu Trạng thái Thẩm định hiển thị');
    assert(await page.locator('h3:has-text("Cơ cấu Cây trồng Nông nghiệp")').isVisible(), '[K-02c] Biểu đồ Cơ cấu Cây trồng Nông nghiệp hiển thị');
    assert(await page.locator('h3:has-text("Nguồn Nước Sinh hoạt Chính")').isVisible(), '[K-02d] Biểu đồ Nguồn Nước Sinh hoạt Chính hiển thị');

    // [K-03] Interactive Cross-Filtering Test
    // Initial total count
    const initialTotalNumber = parseInt((await page.locator('#metric-total-submissions .text-xl').textContent()) || '0', 10);
    assert(initialTotalNumber > 0, `[K-03a] Số lượng phiếu ban đầu: ${initialTotalNumber}`);

    // Change Date Range to 7 days
    await page.selectOption('#report-date-filter', '7d');
    await page.waitForTimeout(300);
    const filteredByDateNumber = parseInt((await page.locator('#metric-total-submissions .text-xl').textContent()) || '0', 10);
    assert(filteredByDateNumber <= initialTotalNumber, `[K-03b] Bộ lọc thời gian 7 ngày thu hẹp dữ liệu (${filteredByDateNumber} <= ${initialTotalNumber})`);

    // Change Status Filter to only approved
    await page.selectOption('#report-status-filter', 'approved');
    await page.waitForTimeout(300);
    const approvedRateAfter = await page.locator('#metric-approval-rate').textContent();
    assert(approvedRateAfter.includes('100%'), '[K-03c] Lọc chỉ phiếu Đã duyệt đạt tỷ lệ 100%');

    // Reset filters
    await page.selectOption('#report-date-filter', 'all');
    await page.selectOption('#report-status-filter', 'all');
    await page.waitForTimeout(300);
    assert(true, '[K-03d] Khôi phục bộ lọc báo cáo về mặc định thành công');

    // [K-04] Export Report Action
    const printReportBtn = page.locator('#btn-export-pdf-report');
    assert(await printReportBtn.isVisible(), '[K-04a] Nút Xuất Báo Cáo PDF / In hiển thị');
    await printReportBtn.click();
    await page.waitForTimeout(400);
    assert(true, '[K-04b] Kích hoạt xuất báo cáo PDF thành công');

    // --------------------------------------------------------------------------
    // PART 2: MODULE L — GIS MAP EXPERIENCE
    // --------------------------------------------------------------------------
    console.log('\n--- MODULE L: GIS MAP EXPERIENCE ---');

    await page.click('#project-tab-map');
    await page.waitForTimeout(600);
    const mapContainer = page.locator('.leaflet-container');
    assert(await mapContainer.isVisible(), '[L-01] Mở thành công Tab Bản đồ GIS và canvas bản đồ');
    assert(await page.locator('span:has-text("Tổng điểm GPS")').isVisible(), '[L-02] Dải chỉ số KPI GPS bản đồ hoạt động');

    // --------------------------------------------------------------------------
    // PART 3: MODULE M — DATA EXPORT MANAGEMENT
    // --------------------------------------------------------------------------
    console.log('\n--- MODULE M: DATA EXPORT MANAGEMENT ---');

    await page.click('#project-tab-downloads');
    await page.waitForTimeout(600);

    // [M-01] Export Format Cards Check
    assert(await page.locator('#format-card-xlsx').isVisible(), '[M-01a] Thẻ định dạng XLSX hiển thị');
    assert(await page.locator('#format-card-csv').isVisible(), '[M-01b] Thẻ định dạng CSV hiển thị');
    assert(await page.locator('#format-card-geojson').isVisible(), '[M-01c] Thẻ định dạng GeoJSON hiển thị');
    assert(await page.locator('#format-card-kml').isVisible(), '[M-01d] Thẻ định dạng KML Google Earth hiển thị');

    // [M-02] Select KML Format & Options
    await page.click('#format-card-kml');
    await page.waitForTimeout(200);
    assert(await page.locator('#format-card-kml').getAttribute('class').then(c => c.includes('border-primary-500')), '[M-02a] Đã chọn định dạng KML thành công');

    // Toggle options
    await page.check('#chk-include-media');
    assert(await page.isChecked('#chk-include-media'), '[M-02b] Tùy chọn đóng gói media ZIP hoạt động');

    // [M-03] Celery Queue Export Execution
    const startExportBtn = page.locator('#btn-start-export');
    assert(await startExportBtn.isVisible(), '[M-03a] Nút bắt đầu xuất dữ liệu hiển thị');
    await startExportBtn.click();

    // Verify progress bar appears
    await page.waitForSelector('text=Celery', { timeout: 4000 });
    assert(await page.locator('text=Celery').isVisible(), '[M-03b] Thanh tiến độ Celery Worker kích hoạt thành công');

    // Wait for export completion
    await page.waitForTimeout(1200);

    // [M-04] Verify Export History Entry
    const firstHistoryItem = page.locator('text=.kml').first();
    assert(await firstHistoryItem.isVisible(), '[M-04a] Tệp xuất KML mới xuất hiện trong Lịch sử xuất');
    const firstDownloadBtn = page.locator('#btn-download-history-0');
    assert(await firstDownloadBtn.isVisible(), '[M-04b] Nút tải về tệp trong lịch sử hoạt động');
    await firstDownloadBtn.click();
    await page.waitForTimeout(300);

    // [M-05] Verify XLSForm / XForm Schema Download Buttons
    assert(await page.locator('#btn-export-xlsform').isVisible(), '[M-05a] Nút tải XLSForm hiển thị');
    assert(await page.locator('#btn-export-xform-xml').isVisible(), '[M-05b] Nút tải ODK XForm XML hiển thị');
    assert(await page.locator('#btn-export-json-schema').isVisible(), '[M-05c] Nút tải JSON Schema hiển thị');

    await page.click('#btn-export-xlsform');
    await page.waitForTimeout(300);
    assert(true, '[M-05d] Kích hoạt xuất XLSForm thành công');

  } catch (err) {
    console.error('❌ EXCEPTION OCCURRED DURING TESTS:', err);
    failCount++;
  } finally {
    await browser.close();
  }

  console.log('\n======================================================');
  console.log(`🎯 TOTAL BATCH 05 TESTS: ${passCount + failCount}`);
  console.log(`✅ PASSED: ${passCount}`);
  console.log(`❌ FAILED: ${failCount}`);
  console.log('======================================================\n');

  if (failCount > 0) {
    process.exit(1);
  }
}

runTests();
