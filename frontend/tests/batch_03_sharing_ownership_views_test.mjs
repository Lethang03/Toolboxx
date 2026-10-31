import { chromium } from 'playwright';

const BASE_URL = 'http://127.0.0.1:5173';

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

async function runBatch03Tests() {
  console.log('================================================================');
  console.log('MUNASHI TOOLBOX — BATCH 03 VERIFICATION SUITE');
  console.log('Modules: Sharing & Permissions (F), Ownership Transfer (G), Project Views (H)');
  console.log('================================================================');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  try {
    // ------------------------------------------------------------------------
    // PART 1: MODULE F — SHARING & PERMISSIONS
    // ------------------------------------------------------------------------
    console.log('\n--- 1. Kiểm tra Module F: Sharing & Permissions ---');
    await page.goto(`${BASE_URL}/projects/proj-1`);
    await page.waitForLoadState('networkidle');

    // Mở Tab Phân quyền
    const sharingTabBtn = page.locator('button:has-text("Phân quyền")').first();
    await sharingTabBtn.click();
    await page.waitForTimeout(500);
    assert(await page.locator('h3:has-text("Phân quyền Hàng")').isVisible(), '[F-01] Mở Tab Phân quyền (SharingTab)');

    // Public Access Settings
    const publicCard = page.locator('h3:has-text("Truy cập Công khai & Nộp bài Ẩn danh")');
    assert(await publicCard.isVisible(), '[F-02] Card Cấu hình Truy cập Công khai');

    const copyLinkBtn = page.locator('button:has-text("Sao chép link Web Form")').first();
    await copyLinkBtn.click();
    await page.waitForTimeout(300);
    assert(await page.locator('text=Đã sao chép liên kết').isVisible(), '[F-03] Nút Sao chép Liên kết Công khai');

    // Collaborators List
    const colRows = page.locator('table').first().locator('tbody tr');
    const colCount = await colRows.count();
    assert(colCount >= 2, `[F-04] Danh sách Cộng tác viên (${colCount} thành viên)`);

    // Add Collaborator
    const addColBtn = page.locator('button:has-text("Thêm cộng tác viên")').first();
    await addColBtn.click();
    await page.waitForTimeout(300);
    assert(await page.locator('h3:has-text("Thêm Cộng tác viên vào Dự án")').isVisible(), '[F-05] Modal Thêm Cộng tác viên');

    await page.fill('input[type="email"]', 'analyst_field@munashi.org');
    await page.selectOption('#invite-role-select', 'analyst');
    await page.locator('label:has-text("Giới hạn hàng") input').check();
    await page.locator('button[type="submit"]:has-text("Cấp quyền ngay")').click();
    await page.waitForTimeout(500);

    assert(await page.locator('td:has-text("analyst_field@munashi.org")').isVisible(), '[F-06] Cộng tác viên mới xuất hiện trong bảng');

    // Toggle Row-level Restriction
    const rowLevelBtn = page.locator('button:has-text("Chỉ xem bài của mình"), button:has-text("Xem toàn bộ dữ liệu")').first();
    const prevText = await rowLevelBtn.innerText();
    await rowLevelBtn.click();
    await page.waitForTimeout(400);
    const newText = await rowLevelBtn.innerText();
    assert(prevText !== newText, `[F-07] Chuyển đổi Giới hạn Hàng Row-level (${prevText} -> ${newText})`);

    // Permission Matrix Table
    const matrixTitle = page.locator('h4:has-text("Ma trận Phân quyền Cấp độ Hệ thống")');
    assert(await matrixTitle.isVisible(), '[F-08] Ma trận Phân quyền Chi tiết (Permission Matrix)');

    // ------------------------------------------------------------------------
    // PART 2: MODULE G — PROJECT OWNERSHIP TRANSFER
    // ------------------------------------------------------------------------
    console.log('\n--- 2. Kiểm tra Module G: Project Ownership Transfer ---');
    const transferCard = page.locator('h3:has-text("Chuyển giao Quyền sở hữu Dự án")');
    assert(await transferCard.isVisible(), '[G-01] Card Chuyển giao Quyền sở hữu Dự án');

    const transferBtn = page.locator('button:has-text("Chuyển quyền sở hữu")').first();
    await transferBtn.click();
    await page.waitForTimeout(300);
    assert(await page.locator('h3:has-text("Xác nhận Chuyển giao Quyền sở hữu Dự án")').isVisible(), '[G-02] Modal Chuyển giao Quyền sở hữu');

    // Verify security warning & button disabled
    const confirmTransferBtn = page.locator('button:has-text("Xác nhận Chuyển quyền")');
    assert(await confirmTransferBtn.isDisabled(), '[G-03] Nút xác nhận bị khóa khi chưa nhập văn bản xác thực');

    // Fill transfer form
    await page.selectOption('#transfer-new-owner-select', { index: 1 }); // Select first available candidate
    await page.fill('input[placeholder*="Ví dụ: Hoàn thành"]', 'Bàn giao quản lý sang trưởng nhóm phân tích');
    await page.fill('input[placeholder="CHUYỂN QUYỀN SỞ HỮU"]', 'CHUYỂN QUYỀN SỞ HỮU');
    await page.waitForTimeout(200);
    assert(await confirmTransferBtn.isEnabled(), '[G-04] Mở khóa nút xác nhận sau khi nhập đúng cú pháp');

    await confirmTransferBtn.click();
    await page.waitForTimeout(600);
    assert(await page.locator('text=Chuyển giao quyền sở hữu thành công').isVisible(), '[G-05] Thực thi Chuyển giao Quyền sở hữu thành công');

    // Verify History Trail
    assert(await page.locator('h5:has-text("Lịch sử Bàn giao Quyền sở hữu")').isVisible(), '[G-06] Ghi nhận Lịch sử Bàn giao (Ownership History Trail)');

    // ------------------------------------------------------------------------
    // PART 3: MODULE H — PROJECT VIEWS & MANAGEMENT
    // ------------------------------------------------------------------------
    console.log('\n--- 3. Kiểm tra Module H: Project Views & Management ---');
    await page.goto(`${BASE_URL}/projects`);
    await page.waitForLoadState('networkidle');

    // Saved View Tabs
    assert(await page.locator('button:has-text("Tất cả Dự án")').isVisible(), '[H-01] Tab Tất cả Dự án');
    assert(await page.locator('button:has-text("Đang hoạt động")').isVisible(), '[H-02] Tab Đang hoạt động');
    assert(await page.locator('button:has-text("Bản nháp")').isVisible(), '[H-03] Tab Bản nháp');
    assert(await page.locator('button:has-text("Đã lưu trữ")').isVisible(), '[H-04] Tab Đã lưu trữ');
    assert(await page.locator('button:has-text("Thùng rác")').isVisible(), '[H-05] Tab Thùng rác (Trash Bin)');

    // Clone Project
    const cloneBtn = page.locator('button[title*="Sao chép dự án"]').first();
    await cloneBtn.click();
    await page.waitForTimeout(300);
    assert(await page.locator('h3:has-text("Sao chép Dự án Khảo sát")').isVisible(), '[H-06] Modal Sao chép Dự án (Clone Project)');

    await page.fill('input[placeholder*="Nhập tên dự án sao chép"]', 'Dự án Sao Chép Kiểm Thử Batch 03');
    await page.locator('button:has-text("Sao chép ngay")').click();
    await page.waitForTimeout(1000);
    assert(await page.locator('text=Dự án Sao Chép Kiểm Thử Batch 03').first().isVisible(), '[H-07] Dự án nhân bản xuất hiện trong bảng');

    // Archive Project
    const archiveBtn = page.locator('button[title*="Lưu trữ dự án"]').first();
    if (await archiveBtn.isVisible()) {
      await archiveBtn.click();
      await page.waitForTimeout(400);
      assert(await page.locator('text=Đã lưu trữ dự án').isVisible(), '[H-08] Lưu trữ Dự án (Archive Project)');
    }

    // Move to Trash (Soft Delete)
    const trashBtn = page.locator('button[title*="Chuyển vào Thùng rác"]').first();
    await trashBtn.click();
    await page.waitForTimeout(300);
    assert(await page.locator('h3:has-text("Chuyển Dự Án vào Thùng Rác")').isVisible(), '[H-09] Modal Chuyển vào Thùng rác');

    await page.locator('button:has-text("Chuyển vào Thùng rác")').last().click();
    await page.waitForTimeout(500);
    assert(await page.locator('text=Đã chuyển dự án vào Thùng rác').isVisible(), '[H-10] Chuyển Dự án vào Thùng rác thành công');

    // Switch to Trash Tab and Restore
    await page.locator('button:has-text("Thùng rác")').click();
    await page.waitForTimeout(400);
    const restoreTrashBtn = page.locator('button:has-text("Khôi phục")').first();
    assert(await restoreTrashBtn.isVisible(), '[H-11] Dự án hiển thị trong Thùng rác với nút Khôi phục');

    await restoreTrashBtn.click();
    await page.waitForTimeout(500);
    assert(await page.locator('text=Đã khôi phục dự án từ Thùng rác').isVisible(), '[H-12] Khôi phục Dự án từ Thùng rác thành công');

    // Bulk Selection Floating Bar
    await page.locator('button:has-text("Tất cả Dự án")').click();
    await page.waitForTimeout(400);

    const firstCheckbox = page.locator('table tbody tr input[type="checkbox"]').first();
    await firstCheckbox.check();
    await page.waitForTimeout(300);
    assert(await page.locator('text=Đã chọn 1 dự án').isVisible(), '[H-13] Thanh công cụ Tác vụ Hàng loạt (Bulk Action Bar) xuất hiện');

    const deselectBtn = page.locator('button:has-text("Bỏ chọn")');
    await deselectBtn.click();
    await page.waitForTimeout(200);
    assert(!(await page.locator('text=Đã chọn 1 dự án').isVisible()), '[H-14] Bỏ chọn hàng loạt');

    // Check console errors
    const fatalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('404') && !e.includes('download')
    );
    assert(fatalErrors.length === 0, `[SYS-01] Zero critical console errors (found ${fatalErrors.length})`);

    console.log('\n================================================================');
    console.log(`BATCH 03 COMPLETED! (${passedCount} passed, ${failedCount} failed)`);
    console.log('================================================================');
  } catch (err) {
    console.error('Batch 03 test run failed:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

runBatch03Tests();
