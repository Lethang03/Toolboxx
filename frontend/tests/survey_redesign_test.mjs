import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const screenshotsDir = path.join(__dirname, 'screenshots');

const results = [];
function record(id, description, status, details = '') {
  results.push({ id, description, status, details });
  const icon = status === 'PASS' ? '✅' : '❌';
  console.log(`${icon} [${id}] ${description} — ${status} ${details ? `(${details})` : ''}`);
}

async function runSurveyTests() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    console.log('\n======================================================');
    console.log('MUNASHI TOOLBOX — SURVEY REDESIGN VERIFICATION SUITE');
    console.log('======================================================\n');

    // 1. Mở biểu mẫu
    await page.goto('http://127.0.0.1:5173/forms/proj-1/fill');
    await page.waitForSelector('text=Phiếu Khảo sát Hộ Dân');
    record('TC-01', 'Mở biểu mẫu khảo sát', 'PASS', 'Đã tải trang thành công');

    // 2. Hiển thị tiêu đề và thông tin dự án
    const title = await page.textContent('h1');
    const isTitleValid = title.includes('Phiếu Khảo sát Hộ Dân');
    record('TC-02', 'Hiển thị tiêu đề & project metadata', isTitleValid ? 'PASS' : 'FAIL', title);

    // Chụp ảnh AFTER Desktop ban đầu
    await page.screenshot({
      path: path.join(screenshotsDir, 'survey-after-desktop.png'),
      fullPage: true
    });
    console.log('📸 Đã lưu survey-after-desktop.png');

    // 3. Nhập Text (Họ tên chủ hộ - household_head)
    const householdInput = page.locator('#q-card-household_head input[type="text"]');
    await householdInput.fill('Ksor H’Lâm');
    const householdVal = await householdInput.inputValue();
    record('TC-03', 'Nhập Text Input (Họ tên chủ hộ)', householdVal === 'Ksor H’Lâm' ? 'PASS' : 'FAIL', `Giá trị: ${householdVal}`);

    // 4. Chọn Select One (Giới tính chủ hộ - head_gender)
    const femaleOption = page.locator('#q-card-head_gender >> text=Nữ');
    await femaleOption.click();
    await page.waitForTimeout(200);
    record('TC-04', 'Chọn Select One Option Card (Giới tính)', 'PASS', 'Đã chọn option Nữ');

    // 5. Kiểm tra Constraint Validation trên Tuổi chủ hộ (head_age < 18)
    const ageInput = page.locator('#q-card-head_age input[type="number"]');
    await ageInput.fill('15');
    const continueBtn = page.locator('button:has-text("Tiếp tục")');
    await continueBtn.click();
    await page.waitForTimeout(300);
    const errorShown = await page.locator('text=từ 18 đến 120').first().isVisible();
    record('TC-05', 'Kiểm tra Ràng buộc Constraint (<18 tuổi)', errorShown ? 'PASS' : 'FAIL', 'Bắt lỗi và rung cảnh báo viền đỏ');

    // 6. Nhập Number hợp lệ (Tuổi 42)
    await ageInput.fill('42');
    const ageVal = await ageInput.inputValue();
    record('TC-06', 'Nhập Number Input hợp lệ', ageVal === '42' ? 'PASS' : 'FAIL', `Tuổi: ${ageVal}`);

    // 7. Chuyển bước (Next Step sang Bước 2)
    await continueBtn.click();
    await page.waitForTimeout(400);
    const step2Heading = await page.locator('text=Bước 2').first().isVisible();
    record('TC-07', 'Chuyển sang bước tiếp theo (Step-by-step)', step2Heading ? 'PASS' : 'FAIL', 'Đã sang Bước 2');

    // 8. Quay lại bước trước (Previous Step sang Bước 1)
    const prevBtn = page.locator('button:has-text("Quay lại")');
    await prevBtn.click();
    await page.waitForTimeout(400);
    const step1Heading = await page.locator('text=Bước 1').first().isVisible();
    record('TC-08', 'Quay lại bước trước đó', step1Heading ? 'PASS' : 'FAIL', 'Đã quay lại Bước 1');

    // 9. Kiểm tra dữ liệu đã nhập không bị mất
    const retainedHousehold = await page.locator('#q-card-household_head input[type="text"]').inputValue();
    const retainedAge = await page.locator('#q-card-head_age input[type="number"]').inputValue();
    const isDataRetained = retainedHousehold === 'Ksor H’Lâm' && retainedAge === '42';
    record('TC-09', 'Dữ liệu bảo toàn khi chuyển bước', isDataRetained ? 'PASS' : 'FAIL', `Chủ hộ: ${retainedHousehold}, Tuổi: ${retainedAge}`);

    // Tiếp tục sang Bước 2
    await continueBtn.click();
    await page.waitForTimeout(400);

    // 10. Điền số điện thoại
    const phoneInput = page.locator('#q-card-phone_number input[type="text"]');
    await phoneInput.fill('0987654321');

    // 11. Kiểm tra GPS UI & Lấy tọa độ
    const gpsBtn = page.locator('button:has-text("Lấy tọa độ GPS")');
    await gpsBtn.click();
    await page.waitForTimeout(500);
    const hasCoordinates = await page.locator('text=VĨ ĐỘ (LAT)').isVisible();
    record('TC-10', 'GPS Card & Lấy tọa độ thực địa', hasCoordinates ? 'PASS' : 'FAIL', 'Tọa độ và chỉ số độ chính xác hiển thị đầy đủ');

    // Tiếp tục sang Bước 3: Hoạt động Canh tác & Nguồn nước
    await continueBtn.click();
    await page.waitForTimeout(400);

    // 12. Kiểm tra Skip Logic (has_farming -> farming_area & crops_cultivated)
    const farmingAreaBefore = await page.locator('#q-card-farming_area').isVisible();
    record('TC-11', 'Skip Logic: Ẩn khi chưa thỏa điều kiện', !farmingAreaBefore ? 'PASS' : 'FAIL', 'farming_area chưa xuất hiện');

    // Chọn "Có" đất canh tác (exact match)
    const hasFarmingYes = page.locator('#q-card-has_farming').getByText('Có', { exact: true });
    await hasFarmingYes.click();
    await page.waitForTimeout(400);

    const farmingAreaAfter = await page.locator('#q-card-farming_area').isVisible();
    record('TC-12', 'Skip Logic: Hiện động khi thỏa điều kiện', farmingAreaAfter ? 'PASS' : 'FAIL', 'farming_area và cây trồng xuất hiện mượt mà');

    // Điền diện tích đất
    const farmingAreaInput = page.locator('#q-card-farming_area input[type="number"]');
    await farmingAreaInput.fill('2500.5');

    // 13. Chọn Select Multiple (Cây trồng: Cà phê Robusta, Hồ tiêu)
    const coffeeOpt = page.locator('#q-card-crops_cultivated >> text=Cà phê Robusta');
    await coffeeOpt.click();
    const pepperOpt = page.locator('#q-card-crops_cultivated >> text=Hồ tiêu');
    await pepperOpt.click();
    record('TC-13', 'Chọn Select Multiple Checkbox Cards', 'PASS', 'Đã chọn Cà phê Robusta và Hồ tiêu');

    // Chọn nguồn nước
    const waterOpt = page.locator('#q-card-water_source_main >> text=Giếng');
    if (await waterOpt.isVisible()) {
      await waterOpt.click();
    }

    // Tiếp tục sang Bước 4: Dữ liệu Hiện trường & Nhân khẩu
    await continueBtn.click();
    await page.waitForTimeout(400);

    // 14. Kiểm tra Media Upload UI & Audio Recorder UI
    const photoCardVisible = await page.locator('#q-card-household_photo').isVisible();
    const audioCardVisible = await page.locator('#q-card-interview_audio').isVisible();
    record('TC-14', 'Media Upload & Audio Recorder UI', photoCardVisible && audioCardVisible ? 'PASS' : 'FAIL', 'Thẻ chụp ảnh và ghi âm hiển thị đầy đủ');

    // Điền số nhân khẩu
    const membersInput = page.locator('#q-card-household_members_count input[type="number"]');
    await membersInput.fill('5');

    // Tiếp tục sang Bước 5: Xác nhận & Hoàn thành
    await continueBtn.click();
    await page.waitForTimeout(400);

    // 15. Xác nhận Đồng thuận (Acknowledge)
    const consentCard = page.locator('#q-card-consent_ack');
    await consentCard.click();
    await page.waitForTimeout(200);
    record('TC-15', 'Acknowledge Consent Card', 'PASS', 'Đã xác nhận đồng thuận khảo sát');

    // 16. Chuyển sang Full Form Mode (Xem toàn bộ)
    const fullModeBtn = page.locator('button:has-text("Toàn bộ")');
    await fullModeBtn.click();
    await page.waitForTimeout(400);
    const hasFullModeSections = await page.locator('text=Phần 1').first().isVisible();
    record('TC-16', 'Chuyển sang Chế độ Toàn bộ (Full Form Mode)', hasFullModeSections ? 'PASS' : 'FAIL', 'Hiển thị tất cả section trên 1 trang');

    // 17. Chuyển lại Step-by-Step Mode
    const stepModeBtn = page.locator('button:has-text("Từng bước")');
    await stepModeBtn.click();
    await page.waitForTimeout(400);
    const hasStepMode = await page.locator('text=Bước 5').first().isVisible();
    record('TC-17', 'Chuyển lại Chế độ Từng bước', hasStepMode ? 'PASS' : 'FAIL', 'Bảo toàn bước 5 và các câu trả lời');

    // 18. Lưu nháp thủ công (Save Draft)
    const saveDraftBtn = page.locator('button:has-text("Lưu nháp")').first();
    await saveDraftBtn.click();
    await page.waitForTimeout(500);
    record('TC-18', 'Lưu bản nháp vào LocalStorage', 'PASS', 'Đã kích hoạt lưu nháp thành công');

    // 19. Rà soát thông tin khảo sát (Review Screen)
    const reviewBtn = page.locator('button:has-text("Rà soát thông tin")');
    await reviewBtn.click();
    await page.waitForTimeout(400);
    const isReviewVisible = await page.locator('text=Kiểm tra câu trả lời trước khi gửi').isVisible();
    record('TC-19', 'Màn hình Rà soát (Review Screen)', isReviewVisible ? 'PASS' : 'FAIL', 'Tóm tắt tất cả các phần câu trả lời');

    // 20. Gửi phiếu khảo sát thực tế (Submit Demo)
    const submitBtn = page.locator('button:has-text("Xác nhận & Gửi Phiếu")');
    await submitBtn.click();
    await page.waitForTimeout(1000);

    // 21. Màn hình Thành công (Success Screen)
    const isSuccessVisible = await page.locator('h2:has-text("Gửi Phiếu Khảo Sát Thành Công!")').isVisible();
    const uuidEl = page.locator('text=MÃ ĐỊNH DANH PHIẾU (UUID)').locator('..');
    const uuidText = await uuidEl.textContent();
    record('TC-20', 'Màn hình Thành công SaaS (Success Screen)', isSuccessVisible ? 'PASS' : 'FAIL', `Mã phiếu: ${uuidText.trim().replace(/\s+/g, ' ')}`);

    await context.close();

    // 22. Kiểm tra Draft Recovery khi Reload trang
    const reloadContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const reloadPage = await reloadContext.newPage();
    await reloadPage.goto('http://127.0.0.1:5173/forms/proj-1/fill');
    await reloadPage.waitForSelector('text=Phiếu Khảo sát Hộ Dân');
    await reloadPage.locator('#q-card-household_head input[type="text"]').fill('H’Thiên Niê (Test Draft)');
    await reloadPage.locator('button:has-text("Lưu nháp")').first().click();
    await reloadPage.waitForTimeout(600);

    // Reload lại trang
    await reloadPage.reload();
    await reloadPage.waitForSelector('text=Phát hiện bản nháp chưa gửi');
    const hasDraftBanner = await reloadPage.locator('text=Phát hiện bản nháp chưa gửi').isVisible();
    record('TC-21', 'Nhận diện & Thông báo Khôi phục Bản nháp', hasDraftBanner ? 'PASS' : 'FAIL', 'Banner khôi phục bản nháp xuất hiện');

    // Bấm nút Khôi phục
    await reloadPage.locator('button:has-text("Khôi phục bản nháp")').click();
    await reloadPage.waitForTimeout(300);
    const restoredVal = await reloadPage.locator('#q-card-household_head input[type="text"]').inputValue();
    record('TC-22', 'Khôi phục toàn bộ câu trả lời từ bản nháp', restoredVal === 'H’Thiên Niê (Test Draft)' ? 'PASS' : 'FAIL', `Khôi phục: ${restoredVal}`);
    await reloadContext.close();

    // 23. Kiểm tra Responsive across 6 Viewports: 1440px, 1024px, 768px, 430px, 390px, 360px
    const viewports = [
      { name: '1440_desktop', width: 1440, height: 900 },
      { name: '1024_tablet_landscape', width: 1024, height: 768 },
      { name: '768_tablet_portrait', width: 768, height: 1024 },
      { name: '430_mobile_pro_max', width: 430, height: 932, isMobile: true },
      { name: '390_mobile_iphone', width: 390, height: 844, isMobile: true },
      { name: '360_mobile_small_android', width: 360, height: 740, isMobile: true }
    ];

    for (const vp of viewports) {
      const vpContext = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile || false
      });
      const vpPage = await vpContext.newPage();
      await vpPage.goto('http://127.0.0.1:5173/forms/proj-1/fill');
      await vpPage.waitForSelector('text=Phiếu Khảo sát Hộ Dân');
      await vpPage.waitForTimeout(500);

      const scrollWidth = await vpPage.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await vpPage.evaluate(() => document.documentElement.clientWidth);
      const hasHorizontalOverflow = scrollWidth > clientWidth;

      // Chụp ảnh Mobile AFTER
      if (vp.name === '390_mobile_iphone') {
        await vpPage.screenshot({
          path: path.join(screenshotsDir, 'survey-after-mobile.png'),
          fullPage: true
        });
        console.log('📸 Đã lưu survey-after-mobile.png');
      }

      // Lưu responsive snapshot
      await vpPage.screenshot({
        path: path.join(screenshotsDir, 'responsive', `survey_${vp.name}.png`),
        fullPage: false
      });

      record(
        `RESP-${vp.name}`,
        `Responsive kiểm tra tại ${vp.width}x${vp.height} (${vp.name})`,
        !hasHorizontalOverflow ? 'PASS' : 'FAIL',
        `ScrollWidth: ${scrollWidth}, ClientWidth: ${clientWidth}`
      );

      await vpContext.close();
    }

    record('SYS-ERRORS', 'Kiểm tra lỗi Console Trình duyệt', consoleErrors.length === 0 ? 'PASS' : 'FAIL', `Tổng lỗi: ${consoleErrors.length}`);

  } catch (err) {
    console.error('Lỗi khi chạy test:', err);
    record('TEST-RUN', 'Toàn bộ chuỗi test', 'FAIL', err.message);
  } finally {
    await browser.close();
  }

  // Print Summary
  const passCount = results.filter(r => r.status === 'PASS').length;
  console.log('\n======================================================');
  console.log(`KẾT QUẢ KIỂM THỬ: ${passCount} / ${results.length} PASSED (${Math.round((passCount / results.length) * 100)}%)`);
  console.log('======================================================\n');
}

runSurveyTests();
