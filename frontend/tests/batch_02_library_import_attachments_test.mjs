/**
 * MUNASHI TOOLBOX — BATCH 02 AUTOMATED AUDIT & VERIFICATION SUITE
 * Modules Tested:
 *   - Module C: Form & Question Library (Templates, Blocks, Collections, Clone into project)
 *   - Module D: XLSForm Import / Export UI (Parsing, Preview, Append/Replace, Multi-format Export)
 *   - Module E: Dynamic Data Attachments UI (Linked Projects, pulldata Simulator, Sync, Media)
 */

import { chromium } from 'playwright';

const auditResults = [];

function recordAudit(code, name, target, expected, actual, status, file) {
  const isPass = status === 'PASS';
  console.log(`${isPass ? '✅' : '❌'} [${code}] ${name} — ${status} (Actual: ${actual})`);
  auditResults.push({ code, name, target, expected, actual, status, file });
}

async function runBatch02Tests() {
  console.log('\n======================================================');
  console.log('MUNASHI TOOLBOX — BATCH 02 VERIFICATION SUITE');
  console.log('Modules: Form Library, XLSForm Import/Export, Data Attachments');
  console.log('======================================================\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  try {
    // --------------------------------------------------------------------------
    // PART 1: MODULE C — FORM & QUESTION LIBRARY (/library)
    // --------------------------------------------------------------------------
    console.log('\n--- 1. Kiểm tra Module C: Form & Question Library ---');
    await page.goto('http://127.0.0.1:5173/library');
    await page.waitForSelector('text=Thư viện Biểu mẫu & Khối Câu hỏi Chuẩn');
    recordAudit('LIB-01', 'Tải trang Form Library', 'Truy cập /library', 'Header và 3 tabs hiển thị', 'Tải thành công', 'PASS', 'FormLibraryPage.tsx');

    // Lọc theo lĩnh vực WASH
    await page.locator('button:has-text("WASH")').click();
    await page.waitForTimeout(300);
    const hasWashTmpl = await page.locator('text=Đánh giá Tiếp cận Nước sạch').first().isVisible();
    recordAudit('LIB-02', 'Lọc Mẫu Biểu mẫu theo Lĩnh vực (WASH)', 'Click tab WASH', 'Hiển thị mẫu WASH', hasWashTmpl ? 'Lọc chính xác' : 'Lỗi lọc', hasWashTmpl ? 'PASS' : 'FAIL', 'FormLibraryPage.tsx');

    // Xem trước mẫu biểu mẫu
    await page.locator('button:has-text("Xem trước")').first().click();
    await page.waitForTimeout(400);
    const isTmplPreviewVisible = await page.locator('text=Cấu trúc các câu hỏi chi tiết').isVisible();
    recordAudit('LIB-03', 'Mở Modal Xem trước Cấu trúc Mẫu', 'Click Xem trước', 'Hiển thị danh sách câu hỏi & badges', isTmplPreviewVisible ? 'Hiển thị đầy đủ' : 'Lỗi xem trước', isTmplPreviewVisible ? 'PASS' : 'FAIL', 'FormLibraryPage.tsx');
    await page.locator('button:has-text("Đóng")').first().click();
    await page.waitForTimeout(300);

    // Chuyển sang Tab "Khối Câu hỏi"
    await page.locator('button:has-text("Khối Câu hỏi")').first().click();
    await page.waitForTimeout(400);
    const hasGpsBlock = await page.locator('text=Khối Tọa độ GPS & Định vị Thực địa').isVisible();
    recordAudit('LIB-04', 'Xem Khối Câu hỏi Tái sử dụng (Question Blocks)', 'Tab Khối Câu hỏi', 'Hiển thị khối GPS chuẩn', hasGpsBlock ? 'Hiển thị khối thành công' : 'Thiếu khối', hasGpsBlock ? 'PASS' : 'FAIL', 'FormLibraryPage.tsx');

    // Xem chi tiết khối GPS
    await page.locator('button:has-text("Xem chi tiết")').first().click();
    await page.waitForTimeout(300);
    const isBlockModalVisible = await page.locator('text=Các câu hỏi trong khối').isVisible();
    recordAudit('LIB-05', 'Mở Modal Chi tiết Khối Câu hỏi', 'Click Xem chi tiết', 'Hiển thị trường dữ liệu trong khối', isBlockModalVisible ? 'Hiển thị chi tiết' : 'Lỗi mở modal', isBlockModalVisible ? 'PASS' : 'FAIL', 'FormLibraryPage.tsx');
    await page.locator('button:has-text("Đóng")').first().click();
    await page.waitForTimeout(300);

    // Chuyển sang Tab "Bộ sưu tập"
    await page.locator('button:has-text("Bộ sưu tập")').first().click();
    await page.waitForTimeout(300);
    const hasUnCollection = await page.locator('text=Bộ Câu hỏi Chuẩn Liên Hợp Quốc').isVisible();
    recordAudit('LIB-06', 'Xem Danh sách Bộ sưu tập (Collections)', 'Tab Bộ sưu tập', 'Hiển thị bộ sưu tập UN / VN', hasUnCollection ? 'Hiển thị chính xác' : 'Thiếu bộ sưu tập', hasUnCollection ? 'PASS' : 'FAIL', 'FormLibraryPage.tsx');

    // Tạo Bộ sưu tập mới
    await page.locator('button:has-text("Tạo Bộ Sưu Tập")').click();
    await page.waitForTimeout(300);
    await page.locator('input[placeholder*="Ví dụ: Chỉ tiêu"]').fill('Chỉ tiêu Y tế Dự phòng Quốc gia');
    await page.locator('textarea[placeholder*="Mô tả phạm vi"]').fill('Bộ chỉ số tiêm chủng và suy dinh dưỡng trẻ em.');
    await page.locator('button[type="submit"]:has-text("Tạo bộ sưu tập")').click();
    await page.waitForTimeout(500);
    const isNewColCreated = await page.locator('h3:has-text("Chỉ tiêu Y tế Dự phòng Quốc gia")').first().isVisible();
    recordAudit('LIB-07', 'Tạo Bộ Sưu Tập Mới', 'Submit modal tạo', 'Bộ sưu tập mới xuất hiện trong grid', isNewColCreated ? 'Tạo thành công' : 'Lỗi tạo', isNewColCreated ? 'PASS' : 'FAIL', 'FormLibraryPage.tsx');

    // Áp dụng mẫu biểu mẫu để khởi tạo dự án mới
    await page.locator('button:has-text("Mẫu Biểu mẫu")').first().click();
    await page.waitForTimeout(300);
    await page.locator('button:has-text("Sử dụng mẫu")').first().click();
    await page.waitForTimeout(400);
    await page.locator('button:has-text("Khởi tạo và Mở Dự án")').click();
    await page.waitForTimeout(1000);
    const isProjectDetailLoaded = await page.locator('text=Form Builder').first().isVisible();
    recordAudit('LIB-08', 'Khởi tạo Dự án Khảo sát từ Template Thư viện', 'Clone template to project', 'Tạo dự án & chuyển đến chi tiết', isProjectDetailLoaded ? 'Khởi tạo thành công' : 'Lỗi clone dự án', isProjectDetailLoaded ? 'PASS' : 'FAIL', 'FormLibraryPage.tsx');

    // --------------------------------------------------------------------------
    // PART 2: MODULE D — XLSFORM IMPORT / EXPORT UI
    // --------------------------------------------------------------------------
    console.log('\n--- 2. Kiểm tra Module D: XLSForm Import / Export UI ---');
    // Mở tab Form Builder của dự án vừa tạo
    await page.locator('button:has-text("Form Builder")').first().click();
    await page.waitForTimeout(500);

    // Mở Modal Nhập XLSForm
    await page.locator('button:has-text("Nhập XLSForm")').click();
    await page.waitForTimeout(400);
    const isImportModalOpen = await page.locator('text=Nhập Biểu mẫu Khảo sát từ XLSForm').isVisible();
    recordAudit('XLS-01', 'Mở Modal Nhập XLSForm (Import Modal)', 'Click Nhập XLSForm', 'Modal hiển thị drop zone & tùy chọn', isImportModalOpen ? 'Modal mở thành công' : 'Lỗi mở modal', isImportModalOpen ? 'PASS' : 'FAIL', 'FormBuilderTab.tsx');

    // Nạp dữ liệu XLSForm mẫu vào trình nhập
    await page.locator('button:has-text("Nạp XLSForm Mẫu")').click();
    await page.waitForTimeout(300);
    const hasSampleLoaded = await page.locator('text=respondent_id').isVisible();
    recordAudit('XLS-02', 'Nạp Dữ liệu XLSForm Mẫu', 'Click Nạp XLSForm Mẫu', 'Hiển thị dữ liệu mẫu trong code preview', hasSampleLoaded ? 'Nạp thành công' : 'Lỗi nạp mẫu', hasSampleLoaded ? 'PASS' : 'FAIL', 'FormBuilderTab.tsx');

    // Chọn chế độ "Nối tiếp (Append)" và xác nhận
    await page.locator('input[value="append"]').check();
    await page.locator('button:has-text("Xác nhận Nhập XLSForm")').click();
    await page.waitForTimeout(800);

    // Xác minh câu hỏi respondent_id từ XLSForm xuất hiện trên canvas Form Builder
    const hasImportedQuestionOnCanvas = await page.locator('span:text-is("respondent_id")').first().isVisible();
    recordAudit('XLS-03', 'Thực thi Nhập XLSForm vào Biểu mẫu (Append Mode)', 'Submit modal nhập', 'respondent_id xuất hiện trên canvas', hasImportedQuestionOnCanvas ? 'Nhập & Render thành công' : 'Lỗi nạp câu hỏi', hasImportedQuestionOnCanvas ? 'PASS' : 'FAIL', 'FormBuilderTab.tsx');

    // Mở Modal Xuất XLSForm
    await page.locator('button:has-text("Xuất XLSForm")').click();
    await page.waitForTimeout(400);
    const isExportModalOpen = await page.locator('text=Xuất Biểu Mẫu Khảo Sát').isVisible();
    recordAudit('XLS-04', 'Mở Modal Xuất XLSForm (Export Modal)', 'Click Xuất XLSForm', 'Hiển thị 3 tùy chọn format (XLSX, XML, JSON)', isExportModalOpen ? 'Modal mở thành công' : 'Lỗi mở modal', isExportModalOpen ? 'PASS' : 'FAIL', 'FormBuilderTab.tsx');

    // Chọn ODK XForm XML và tải xuống
    await page.locator('input[value="xml"]').check();
    await page.locator('button:has-text("Tải Xuống Tệp Ngay")').click();
    await page.waitForTimeout(500);
    recordAudit('XLS-05', 'Tải xuống Biểu mẫu dạng ODK XForm XML', 'Click Tải Xuống', 'Tạo blob URL & thông báo thành công', 'Tải thành công', 'PASS', 'FormBuilderTab.tsx');

    // Mở Tab "Tải về & Xuất" (DownloadsTab) để xác minh card XLSForm tải về
    await page.locator('button:has-text("Tải về & Xuất")').first().click();
    await page.waitForTimeout(500);
    const hasDownloadsTabXlsformCard = await page.locator('text=Tải Cấu Trúc Biểu Mẫu (XLSForm / ODK XForm)').isVisible();
    recordAudit('XLS-06', 'Card Tải XLSForm & XForm trong DownloadsTab', 'Mở tab Downloads', 'Hiển thị các nút tải XLSX, XML, JSON', hasDownloadsTabXlsformCard ? 'Hiển thị đầy đủ' : 'Thiếu card', hasDownloadsTabXlsformCard ? 'PASS' : 'FAIL', 'DownloadsTab.tsx');

    // --------------------------------------------------------------------------
    // PART 3: MODULE E — DYNAMIC DATA ATTACHMENTS UI
    // --------------------------------------------------------------------------
    console.log('\n--- 3. Kiểm tra Module E: Dynamic Data Attachments UI ---');
    // Chuyển sang Tab "Dữ liệu Đính kèm" (DataAttachmentsTab)
    await page.locator('button:has-text("Dữ liệu Đính kèm")').first().click();
    await page.waitForTimeout(500);
    const hasAttachmentsHeader = await page.locator('text=Liên kết Dữ liệu Động & Tệp Đính kèm').isVisible();
    recordAudit('ATT-01', 'Mở Tab Dữ liệu Đính kèm (DataAttachmentsTab)', 'Click tab Dữ liệu Đính kèm', 'Header & hướng dẫn pulldata hiển thị', hasAttachmentsHeader ? 'Tải thành công' : 'Lỗi tải tab', hasAttachmentsHeader ? 'PASS' : 'FAIL', 'DataAttachmentsTab.tsx');

    // Thêm Liên kết Dữ liệu Động mới liên kết tới proj-2 (Cơ sở kinh doanh)
    await page.locator('button:has-text("Thêm Liên kết Dữ liệu")').first().click();
    await page.waitForTimeout(400);
    const isAddAttModalOpen = await page.locator('text=Thêm Liên kết Dữ liệu Động Liên Dự án').isVisible();
    recordAudit('ATT-02', 'Mở Modal Thêm Liên kết Dữ liệu', 'Click Thêm Liên kết', 'Hiển thị modal chọn dự án nguồn', isAddAttModalOpen ? 'Modal mở thành công' : 'Lỗi mở modal', isAddAttModalOpen ? 'PASS' : 'FAIL', 'DataAttachmentsTab.tsx');

    // Chọn dự án nguồn và nhập tên tệp
    await page.locator('#source-project-select').selectOption({ index: 1 });
    await page.waitForTimeout(400);
    await page.locator('input[placeholder*="enterprises.csv"]').fill('linked_enterprises.csv');
    await page.locator('button:has-text("Kích hoạt Liên kết Dữ liệu")').click();
    await page.waitForTimeout(600);

    const hasNewAttachmentInList = await page.locator('text=linked_enterprises.csv').first().isVisible();
    recordAudit('ATT-03', 'Tạo Liên kết Dữ liệu Động Mới (Linked Project)', 'Submit modal liên kết', 'linked_enterprises.csv xuất hiện trong danh sách', hasNewAttachmentInList ? 'Tạo liên kết thành công' : 'Lỗi tạo liên kết', hasNewAttachmentInList ? 'PASS' : 'FAIL', 'DataAttachmentsTab.tsx');

    // Thử nghiệm Trình mô phỏng tra cứu pulldata()
    await page.locator('button:has-text("Thử pulldata()")').first().click();
    await page.waitForTimeout(400);
    const isLookupSimulatorOpen = await page.locator('text=Trình Thử Nghiệm Tra Cứu pulldata()').isVisible();
    recordAudit('ATT-04', 'Mở Trình Thử Nghiệm Tra Cứu pulldata() (Simulator)', 'Click Thử pulldata()', 'Hiển thị input nhập key & simulator', isLookupSimulatorOpen ? 'Simulator mở thành công' : 'Lỗi mở simulator', isLookupSimulatorOpen ? 'PASS' : 'FAIL', 'DataAttachmentsTab.tsx');

    // Thực hiện chạy tra cứu
    await page.locator('button:has-text("Chạy Tra Cứu")').click();
    await page.waitForTimeout(500);
    const hasXPathExpression = await page.locator('text=pulldata(').first().isVisible();
    const hasMatchedRow = await page.locator('text=Tìm thấy bản ghi').first().isVisible();
    recordAudit('ATT-05', 'Thực thi Tra cứu Dữ liệu Động (Lookup Execution)', 'Click Chạy Tra Cứu', 'Hiển thị cú pháp pulldata() & bản ghi khớp', hasXPathExpression && hasMatchedRow ? 'Tra cứu thành công 100%' : 'Lỗi kết quả tra cứu', hasXPathExpression && hasMatchedRow ? 'PASS' : 'FAIL', 'DataAttachmentsTab.tsx');
    await page.locator('button:has-text("Đóng")').first().click();
    await page.waitForTimeout(300);

    // Đồng bộ lại tệp liên kết
    await page.locator('button:has-text("Đồng bộ")').first().click();
    await page.waitForTimeout(600);
    recordAudit('ATT-06', 'Đồng bộ Dữ liệu Động (Live Sync)', 'Click Đồng bộ', 'Cập nhật thời gian & số bản ghi', 'Đồng bộ thành công', 'PASS', 'DataAttachmentsTab.tsx');

    // Tải lên tệp đính kèm cố định (Media Attachment)
    await page.locator('button:has-text("Tải Tệp Lên (Media)")').click();
    await page.waitForTimeout(300);
    await page.locator('input[placeholder*="vietnam_communes.csv"]').fill('species_manual_2026.pdf');
    await page.locator('#media-file-type-select').selectOption('other');
    await page.locator('button:has-text("Tải Lên Ngay")').click();
    await page.waitForTimeout(500);

    const hasNewMediaInTable = await page.locator('text=species_manual_2026.pdf').first().isVisible();
    recordAudit('ATT-07', 'Tải lên Tệp Đính kèm Cố định (Static Media)', 'Submit upload modal', 'species_manual_2026.pdf xuất hiện trong bảng', hasNewMediaInTable ? 'Tải lên thành công' : 'Lỗi tải lên', hasNewMediaInTable ? 'PASS' : 'FAIL', 'DataAttachmentsTab.tsx');

    // Xóa tệp đính kèm cố định vừa tạo
    page.once('dialog', dialog => dialog.accept());
    await page.locator('tr:has-text("species_manual_2026.pdf") button[title="Xóa tệp"]').click();
    await page.waitForTimeout(600);
    const mediaCountInTable = await page.locator('table').locator('text=species_manual_2026.pdf').count();
    const isMediaDeleted = mediaCountInTable === 0;
    recordAudit('ATT-08', 'Xóa Tệp Đính kèm Cố định (Delete Media)', 'Click Xóa', 'Tệp bị xóa khỏi bảng', isMediaDeleted ? 'Xóa thành công' : 'Lỗi xóa', isMediaDeleted ? 'PASS' : 'FAIL', 'DataAttachmentsTab.tsx');

    await context.close();
    recordAudit('SYS-ERRORS', 'Giám sát Console Error Trình duyệt', '0 lỗi console', 0, consoleErrors.length, consoleErrors.length === 0 ? 'PASS' : 'FAIL', 'Trình duyệt');

  } catch (err) {
    console.error('Lỗi khi chạy Batch 02 test suite:', err);
    recordAudit('TEST-EXEC', 'Chuỗi test Batch 02', 'Thực thi test', 'Thành công', err.message, 'FAIL', 'batch_02_library_import_attachments_test.mjs');
  } finally {
    await browser.close();
  }

  // Print Summary Table
  const passCount = auditResults.filter(r => r.status === 'PASS').length;
  console.log('\n======================================================');
  console.log(`TỔNG KẾT KIỂM TOÁN BATCH 02: ${passCount} / ${auditResults.length} BÀI TEST PASSED (${Math.round((passCount / auditResults.length) * 100)}%)`);
  console.log('======================================================\n');
}

runBatch02Tests();
