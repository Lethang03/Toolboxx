import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

async function runVerification() {
  console.log('🚀 Starting Munashi Toolbox Automated Frontend Verification...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const screenshotsDir = path.resolve('tests', 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  try {
    // 1. Visit Login
    console.log('1. Testing Login Page...');
    await page.goto('http://127.0.0.1:5173/login');
    await page.waitForSelector('text=Munashi Toolbox');
    await page.screenshot({ path: path.join(screenshotsDir, '01_login_page.png') });
    console.log('   ✓ Login page loaded successfully');

    // 2. Perform Login
    console.log('2. Performing Authentication...');
    // Click surveyor button for direct login without MFA prompt
    await page.click('text=Điều tra viên');
    await page.click('button:has-text("Đăng nhập hệ thống")');
    await page.waitForURL('**/dashboard');
    console.log('   ✓ Logged in to Dashboard');

    // 3. Test Dashboard
    console.log('3. Testing Dashboard Page...');
    await page.waitForSelector('text=Khảo sát Nông nghiệp & Dân sinh Gia Lai 2026');
    await page.screenshot({ path: path.join(screenshotsDir, '02_dashboard.png') });
    console.log('   ✓ Dashboard projects loaded');

    // 4. Test Project Detail & Overview
    console.log('4. Testing Project Detail & Overview...');
    await page.click('text=Khảo sát Nông nghiệp & Dân sinh Gia Lai 2026');
    await page.waitForSelector('text=Liên kết Thu thập Dữ liệu Trực tuyến');
    await page.screenshot({ path: path.join(screenshotsDir, '03_project_overview.png') });
    console.log('   ✓ Project Overview verified');

    // 5. Test Form Builder Tab
    console.log('5. Testing Form Builder Tab...');
    await page.click('button:has-text("Form Builder")');
    await page.waitForSelector('text=Họ và tên chủ hộ');
    await page.screenshot({ path: path.join(screenshotsDir, '04_form_builder.png') });
    console.log('   ✓ Form Builder rendered questions');

    // Test Form Validation in Builder
    await page.click('button:has-text("Kiểm tra biểu mẫu")');
    await page.waitForSelector('text=Biểu mẫu hợp lệ 100%');
    console.log('   ✓ Form Schema validation passed');

    // 6. Test Data Submissions Tab
    console.log('6. Testing Data Submissions Tab...');
    await page.click('button:has-text("Dữ liệu")');
    await page.waitForSelector('text=Rơ Châm H’Bích');
    await page.screenshot({ path: path.join(screenshotsDir, '05_submissions_table.png') });
    console.log('   ✓ Submissions table rendered');

    // 7. Test Map View Tab
    console.log('7. Testing Map View Tab...');
    await page.click('button:has-text("Bản đồ GPS")');
    await page.waitForSelector('text=Bản đồ Vị trí Khảo sát');
    await page.waitForSelector('.leaflet-container', { state: 'attached' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(screenshotsDir, '06_map_view.png') });
    console.log('   ✓ Leaflet PostGIS Map rendered');

    // 8. Test Reports Tab
    console.log('8. Testing Reports Tab...');
    await page.click('button:has-text("Thống kê")');
    await page.waitForSelector('text=Phân bổ Trạng thái Thẩm định');
    await page.screenshot({ path: path.join(screenshotsDir, '07_reports.png') });
    console.log('   ✓ Reports & Analytics rendered');

    // 9. Test Downloads Tab
    console.log('9. Testing Downloads Tab...');
    await page.click('button:has-text("Tải về & Xuất")');
    await page.waitForSelector('text=Cấu hình Xuất Dữ liệu Khảo sát');
    await page.screenshot({ path: path.join(screenshotsDir, '08_downloads.png') });
    console.log('   ✓ Downloads & Export options verified');

    // 10. Test AI Studio Tab
    console.log('10. Testing AI Studio Tab...');
    await page.click('button:has-text("AI Studio")');
    await page.waitForSelector('text=Văn bản Chuyển đổi Từ Giọng nói');
    await page.screenshot({ path: path.join(screenshotsDir, '09_ai_studio.png') });
    console.log('   ✓ AI Studio audio transcription rendered');

    // 11. Test Public Web Survey Collection Flow
    console.log('11. Testing Public Web Survey Collection...');
    const surveyPage = await context.newPage();
    await surveyPage.goto('http://127.0.0.1:5173/forms/proj-1/fill');
    await surveyPage.waitForSelector('text=Phiếu Khảo sát Hộ Dân & Hoạt động Canh tác');
    
    // Fill in required questions
    await surveyPage.fill('input[placeholder="Nhập câu trả lời..."]', 'Kiểm Thử Tự Động Playwright');
    // Click yes for has_farming to test skip logic
    await surveyPage.click('input[name="has_farming"][value="yes"]');
    // Ensure farming_area appears due to skip logic
    await surveyPage.waitForSelector('text=9. Tổng diện tích đất canh tác');
    console.log('   ✓ Skip logic verified: farming area appeared dynamically');

    await surveyPage.screenshot({ path: path.join(screenshotsDir, '10_public_survey.png') });

    console.log('🎉 ALL 11 VERIFICATION STAGES PASSED FLAWLESSLY!');
  } catch (err) {
    console.error('❌ Verification failed:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runVerification();
