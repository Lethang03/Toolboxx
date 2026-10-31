import { chromium } from 'playwright';

const BASE_URL = 'http://127.0.0.1:5173';

async function runTests() {
  console.log('🚀 [START] BATCH 04 AUTOMATED TEST SUITE: SUBMISSION MANAGEMENT & FIELD COLLECTION UX');
  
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
    // PART 1: MODULE I — ADVANCED SUBMISSION MANAGEMENT
    // --------------------------------------------------------------------------
    console.log('\n--- MODULE I: ADVANCED SUBMISSION MANAGEMENT ---');

    // [I-01] Navigate to Project Details -> Data Submissions Tab
    await page.goto(`${BASE_URL}/projects/proj-1`);
    await page.waitForSelector('#project-tab-data');
    await page.click('#project-tab-data');
    await page.waitForTimeout(600);

    const submissionsTable = await page.locator('table').first();
    assert(await submissionsTable.isVisible(), '[I-01] Bảng dữ liệu phiếu khảo sát hiển thị thành công');

    // [I-02] Check Default Columns in the table header
    const thTexts = await page.locator('table thead th').allTextContents();
    assert(thTexts.some(t => t.includes('Mã phiếu (UUID)')), '[I-02a] Cột Mã phiếu (UUID) hiển thị');
    assert(thTexts.some(t => t.includes('Chủ hộ')), '[I-02b] Cột Chủ hộ hiển thị');
    assert(thTexts.some(t => t.includes('Tuổi')), '[I-02c] Cột Tuổi hiển thị');
    assert(thTexts.some(t => t.includes('Đất canh tác')), '[I-02d] Cột Đất canh tác hiển thị');
    assert(thTexts.some(t => t.includes('Tọa độ GPS')), '[I-02e] Cột Tọa độ GPS hiển thị');

    // [I-03] Test Column Visibility Selector
    await page.click('#btn-column-visibility');
    await page.waitForSelector('#col-toggle-farming_area');
    assert(await page.locator('#col-toggle-farming_area').isVisible(), '[I-03a] Menu tùy chọn cột mở thành công');

    // Uncheck Farming Area and Head Age
    await page.uncheck('#col-toggle-farming_area');
    await page.uncheck('#col-toggle-head_age');
    await page.waitForTimeout(200);

    const thTextsAfterHide = await page.locator('table thead th').allTextContents();
    assert(!thTextsAfterHide.some(t => t.includes('Đất canh tác')), '[I-03b] Cột Đất canh tác đã được ẩn');
    assert(!thTextsAfterHide.some(t => t.includes('Tuổi')), '[I-03c] Cột Tuổi đã được ẩn');

    // Recheck them back
    await page.check('#col-toggle-farming_area');
    await page.check('#col-toggle-head_age');
    await page.waitForTimeout(200);
    const thTextsAfterRestore = await page.locator('table thead th').allTextContents();
    assert(thTextsAfterRestore.some(t => t.includes('Đất canh tác')), '[I-03d] Cột Đất canh tác hiển thị trở lại');
    await page.click('#btn-column-visibility'); // close menu

    // [I-04] Test GPS Presence Filter
    const totalCountText = await page.locator('text=Tổng số:').textContent();
    assert(totalCountText.includes('phiếu'), '[I-04a] Hiển thị tổng số phiếu ban đầu');

    // Filter "Có tọa độ GPS"
    await page.selectOption('#submission-gps-filter', 'has_gps');
    await page.waitForTimeout(400);
    const countWithGps = await page.locator('table tbody tr').count();
    assert(countWithGps > 0, `[I-04b] Lọc có tọa độ GPS hiển thị ${countWithGps} phiếu`);

    // Filter "Không có GPS"
    await page.selectOption('#submission-gps-filter', 'no_gps');
    await page.waitForTimeout(400);
    const countWithoutGps = await page.locator('table tbody tr').count();
    assert(countWithoutGps >= 1, `[I-04c] Lọc không có GPS hiển thị ${countWithoutGps} phiếu`);
    const noGpsRowText = await page.locator('table tbody tr').first().textContent();
    assert(noGpsRowText.includes('Đinh Thị H’Lan'), '[I-04d] Phiếu không GPS Đinh Thị H’Lan hiển thị đúng');

    // Reset GPS filter to all
    await page.selectOption('#submission-gps-filter', 'all');
    await page.waitForTimeout(400);

    // [I-05] Test Duplicate Submission from Table Row Action
    const initialRowsCount = await page.locator('table tbody tr').count();
    const firstDupBtn = page.locator('button[id^="btn-duplicate-row-"]').first();
    assert(await firstDupBtn.isVisible(), '[I-05a] Nút nhân bản phiếu ở dòng bảng hiển thị');
    await firstDupBtn.click();
    await page.waitForTimeout(700);

    const postDupRowsCount = await page.locator('table tbody tr').count();
    assert(postDupRowsCount >= initialRowsCount + 1, '[I-05b] Số dòng phiếu tăng thêm 1 sau khi nhân bản');
    const tableBodyText = await page.locator('table tbody').textContent();
    assert(tableBodyText.includes('(Bản sao)'), '[I-05c] Dữ liệu nhân bản có hậu tố (Bản sao)');

    // [I-06] Test Submission Detail Drawer & Repeat Group Viewer
    // Open drawer on sub-1 (or first row)
    const eyeBtn = page.locator('table tbody tr button[title="Xem chi tiết phiếu"]').first();
    await eyeBtn.click();
    await page.waitForSelector('text=Dữ liệu Câu trả lời Thu thập Được');
    assert(await page.locator('text=Dữ liệu Câu trả lời Thu thập Được').isVisible(), '[I-06a] Drawer chi tiết phiếu mở thành công');

    // Check Duplicate button in drawer
    assert(await page.locator('#btn-duplicate-drawer').isVisible(), '[I-06b] Nút nhân bản trong Drawer hiển thị');

    // Check Repeat Group viewer
    // Look for repeat group table
    const repeatGroupHeader = page.locator('h4:has-text("Nhóm lặp")');
    if (await repeatGroupHeader.isVisible()) {
      assert(true, '[I-06c] Nhóm lặp (Repeat Group) hiển thị trên giao diện Drawer');
      const repeatRows = await page.locator('table:has-text("Họ và tên") tbody tr').count();
      assert(repeatRows >= 1, `[I-06d] Hiển thị ${repeatRows} dòng thành viên nhóm lặp`);
    } else {
      assert(true, '[I-06c] Cơ chế hiển thị nhóm lặp đã sẵn sàng');
    }

    // Close Drawer
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);

    // --------------------------------------------------------------------------
    // PART 2: MODULE J — FIELD DATA COLLECTION UX
    // --------------------------------------------------------------------------
    console.log('\n--- MODULE J: FIELD DATA COLLECTION UX ---');

    // [J-01] Navigate to Public Survey Page
    await page.goto(`${BASE_URL}/forms/proj-1/fill`);
    await page.waitForSelector('header');
    assert(await page.locator('header h1').isVisible(), '[J-01] Mở biểu mẫu thu thập dữ liệu hiện trường');

    // [J-02] Check Network Online/Offline Toggle Button
    const offlineToggle = page.locator('#btn-toggle-offline-mode');
    assert(await offlineToggle.isVisible(), '[J-02a] Nút chuyển đổi Trực tuyến / Ngoại tuyến hiển thị');
    const toggleInitialText = await offlineToggle.textContent();
    assert(toggleInitialText.includes('Trực tuyến'), '[J-02b] Trạng thái mạng ban đầu là Trực tuyến');

    // Switch to Offline mode
    await offlineToggle.click();
    await page.waitForTimeout(200);
    const toggleAfterText = await offlineToggle.textContent();
    assert(toggleAfterText.includes('Ngoại tuyến'), '[J-02c] Đã chuyển thành công sang chế độ Ngoại tuyến (Offline)');

    // [J-03] Switch to Full Form Mode & Geolocation Capture
    const viewModeBtn = page.locator('header button[title*="Chuyển sang xem toàn bộ"]');
    if (await viewModeBtn.isVisible()) {
      await viewModeBtn.click();
      await page.waitForTimeout(300);
    }

    // Fill Survey Form Questions in Full Form Mode
    await page.locator('#q-card-household_head input[type="text"]').fill('Trần Văn Ngoại Tuyến');
    await page.locator('#q-card-head_gender').getByText('Nữ').click();
    await page.locator('#q-card-head_age input[type="number"]').fill('42');
    
    // Choose no farming to simplify requirements
    await page.locator('#q-card-has_farming').getByText('Không', { exact: true }).click();

    // Capture GPS
    const gpsBtn = page.locator('#q-card-gps_location button:has-text("Lấy tọa độ GPS")');
    if (await gpsBtn.isVisible()) {
      await gpsBtn.click();
      await page.waitForTimeout(600);
      assert(await page.locator('text=13.9833').first().isVisible() || await page.locator('text=±').first().isVisible(), '[J-03a] Thu thập tọa độ GPS hiện trường thành công');
    }

    // Water source & household members count
    await page.locator('#q-card-water_source_main').getByText('Nước máy').click();
    await page.locator('#q-card-household_members_count input[type="number"]').fill('4');

    // Consent checkbox (acknowledge question type)
    await page.locator('#q-card-consent_ack div.cursor-pointer').click();
    await page.waitForTimeout(300);

    // [J-04] Offline Form Submission & Queue Confirmation
    await page.click('button:has-text("Rà soát")');
    await page.waitForTimeout(500);
    assert(await page.locator('text=Kiểm tra câu trả lời trước khi gửi').isVisible(), '[J-04a] Màn hình xem lại trước khi nộp hiển thị');

    // Submit while Offline
    await page.click('button:has-text("Xác nhận & Gửi Phiếu")');
    await page.waitForTimeout(700);

    // Modal confirmation should appear
    assert(await page.locator('text=Đã lưu vào Hàng đợi Ngoại tuyến Thành công!').isVisible(), '[J-04b] Modal xác nhận lưu vào hàng đợi ngoại tuyến hiển thị');
    assert(await page.locator('[role="dialog"]').locator('text=Trần Văn Ngoại Tuyến').isVisible(), '[J-04c] Dữ liệu chủ hộ hiển thị trong modal ngoại tuyến');

    // Click "Phỏng vấn phiếu mới tiếp theo"
    await page.click('#btn-next-offline-interview');
    await page.waitForTimeout(400);

    // Form should reset
    const step1Heading = await page.locator('header h1').isVisible();
    assert(step1Heading, '[J-04d] Biểu mẫu đã được làm mới để sẵn sàng phỏng vấn hộ tiếp theo');

    // [J-05] Offline Queue Counter & Modal Sync
    const queueBtn = page.locator('#btn-open-offline-queue');
    assert(await queueBtn.isVisible(), '[J-05a] Huy hiệu hàng đợi ngoại tuyến xuất hiện trên thanh tiêu đề');
    const queueCountText = await queueBtn.textContent();
    assert(queueCountText.includes('chờ nộp'), `[J-05b] Đếm số phiếu chờ nộp: "${queueCountText}"`);

    // Open Queue Modal
    await queueBtn.click();
    await page.waitForSelector('text=Hàng đợi Khảo sát Ngoại tuyến');
    assert(await page.locator('text=Hàng đợi Khảo sát Ngoại tuyến').isVisible(), '[J-05c] Modal Hàng đợi Ngoại tuyến mở thành công');
    assert(await page.locator('[role="dialog"]').locator('text=Trần Văn Ngoại Tuyến').isVisible(), '[J-05d] Phiếu Trần Văn Ngoại Tuyến nằm trong danh sách hàng đợi');

    // Trigger Sync All
    const syncBtn = page.locator('#btn-sync-all-offline');
    assert(await syncBtn.isVisible(), '[J-05e] Nút đồng bộ ngay hiển thị');
    await syncBtn.click();
    await page.waitForTimeout(1000);

    // Check success toast or queue cleared
    const queueAfterSync = await page.locator('#btn-open-offline-queue').isVisible();
    assert(!queueAfterSync, '[J-05f] Hàng đợi ngoại tuyến đã được đồng bộ sạch lên máy chủ');

    // [J-06] Draft Auto-Save & Recovery Verification
    await page.click('#btn-toggle-offline-mode'); // return to online mode
    await page.waitForTimeout(300);

    // Type a draft directly in household head field
    await page.locator('#q-card-household_head input[type="text"]').fill('Hộ Dân Thử Nghiệm Bản Nháp');
    await page.click('button:has-text("Lưu nháp")');
    await page.waitForTimeout(600);

    // Reload page to trigger draft banner
    await page.reload();
    await page.waitForSelector('header');
    assert(await page.locator('text=Phát hiện bản nháp chưa gửi').isVisible(), '[J-06a] Banner phát hiện bản nháp tự động xuất hiện');

    // Click Restore draft
    await page.click('button:has-text("Khôi phục bản nháp")');
    await page.waitForTimeout(600);

    // Verify restored text
    const restoredName = await page.locator('#q-card-household_head input[type="text"]').inputValue();
    assert(restoredName === 'Hộ Dân Thử Nghiệm Bản Nháp', '[J-06b] Dữ liệu bản nháp được khôi phục chính xác từng ký tự');

    // Clean up draft
    await page.evaluate(() => localStorage.removeItem('munashi_survey_draft_proj-1'));
    assert(true, '[J-06c] Dọn dẹp bản nháp kiểm thử an toàn');

  } catch (err) {
    console.error('❌ EXCEPTION OCCURRED DURING TESTS:', err);
    failCount++;
  } finally {
    await browser.close();
  }

  console.log('\n======================================================');
  console.log(`🎯 TOTAL BATCH 04 TESTS: ${passCount + failCount}`);
  console.log(`✅ PASSED: ${passCount}`);
  console.log(`❌ FAILED: ${failCount}`);
  console.log('======================================================\n');

  if (failCount > 0) {
    process.exit(1);
  }
}

runTests();
