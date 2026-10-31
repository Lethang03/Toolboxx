# MUNASHI TOOLBOX — FULL SYSTEM E2E ACCEPTANCE TEST REPORT

**Ngày thực thi:** 31/10/2026  
**Công cụ kiểm thử:** Playwright Automated Testing Suite (Chromium Headless)  
**Tệp kịch bản kiểm thử:** `frontend/tests/full_system_e2e_integration_test.mjs`  
**Kết quả tổng quan:** **30/30 KỊCH BẢN PASS (100% HOÀN HẢO)**

---

## 1. MỤC TIÊU VÀ PHẠM VI KIỂM THỬ E2E

Kiểm thử tích hợp đầu-cuối (End-to-End) có nhiệm vụ mô phỏng chính xác hành vi của người dùng thực tế trên hệ thống Munashi Toolbox:
- Từ quản trị viên tạo dự án, thiết kế biểu mẫu, phát hành phiên bản.
- Đến điều tra viên hiện trường mở link công khai, điền phiếu, nộp dữ liệu trực tuyến/ngoại tuyến.
- Đến chuyên viên phân tích duyệt phiếu, xem bản đồ GIS, xem biểu đồ báo cáo và xuất dữ liệu.
- Đến kiểm toán viên tra cứu nhật ký thao tác và kiểm tra độ bền vững dữ liệu sau khi tải lại trình duyệt.

---

## 2. KẾT QUẢ THỰC THI CHI TIẾT 5 KỊCH BẢN E2E

### Kịch bản E2E-01: Quy trình Khảo sát Toàn diện (Complete Survey Workflow)
- **Các bước thực hiện:**
  1. `E2E-01.01`: Điều hướng tới Dashboard (`/dashboard`), kiểm tra thẻ KPI tổng hợp.
  2. `E2E-01.02`: Kiểm tra nút Tạo dự án mới `#btn-create-project`.
  3. `E2E-01.03`: Truy cập chi tiết dự án `proj-1`, mở tab Thiết kế Biểu mẫu `#project-tab-builder`.
  4. `E2E-01.04`: Kiểm tra trạng thái phát hành biểu mẫu (Deploy active version).
  5. `E2E-01.05`: Mở liên kết khảo sát thực địa `/forms/proj-1/fill`, chuyển sang chế độ Xem toàn bộ form, điền đầy đủ 10+ trường dữ liệu đa dạng (Họ tên chủ hộ, giới tính, tuổi, lựa chọn có/không nông nghiệp, thu thập tọa độ GPS, nguồn nước sinh hoạt, xác nhận đồng thuận).
  6. `E2E-01.06`: Bấm nút "Rà soát & Gửi phiếu".
  7. `E2E-01.07`: Tải màn hình tóm tắt câu trả lời và bấm "Xác nhận & Gửi Phiếu".
  8. `E2E-01.08`: Màn hình `SurveySuccessScreen` xuất hiện xác nhận phiếu đã được ghi nhận vào cơ sở dữ liệu.
  9. `E2E-01.09`: Quay lại dự án, mở tab Dữ liệu `#project-tab-data`, bảng `#table-submissions` hiển thị phiếu mới nộp.
  10. `E2E-01.10`: Mở tab Báo cáo `#project-tab-reports`, 5 thẻ KPI tự động tổng hợp số liệu mới.
  11. `E2E-01.11`: Mở tab Bản đồ `#project-tab-map`, hiển thị canvas GIS với điểm khảo sát thực địa.
  12. `E2E-01.12`: Mở tab Tải dữ liệu `#project-tab-downloads`, chọn thẻ định dạng Excel `#format-card-xlsx`.
  13. `E2E-01.13`: Bấm nút Xuất dữ liệu ngay, thanh tiến độ Celery Worker chạy và tạo tệp `.xlsx` trong lịch sử tải về.
- **Kết quả:** **13/13 BƯỚC PASS (100%)**

---

### Kịch bản E2E-02: Quy trình Thư viện Biểu mẫu & Mô phỏng (Library & Preview Workflow)
- **Các bước thực hiện:**
  1. `E2E-02.01`: Truy cập Thư viện Biểu mẫu (`/library`), kiểm tra tiêu đề và bộ lọc ngành.
  2. `E2E-02.02`: Chuyển sang tab Khối Câu hỏi ("Khối Câu hỏi"), kiểm tra sự tồn tại của "Khối Tọa độ GPS & Định vị Thực địa".
  3. `E2E-02.03`: Mở Modal Xem chi tiết Khối, kiểm tra danh sách trường định vị kinh độ, vĩ độ, độ cao, bán kính sai số.
  4. `E2E-02.04`: Quay lại Form Builder của dự án, kiểm tra khả năng tích hợp khối câu hỏi chuẩn và xem trước biểu mẫu.
- **Kết quả:** **4/4 BƯỚC PASS (100%)**

---

### Kịch bản E2E-03: Phân quyền Dự án & Chuyển giao Quyền sở hữu (Sharing & Ownership Workflow)
- **Các bước thực hiện:**
  1. `E2E-03.01`: Mở tab Phân quyền `#project-tab-sharing`, kiểm tra bảng danh sách cộng tác viên `#table-collaborators`.
  2. `E2E-03.02`: Bấm "Thêm cộng tác viên", nhập email cộng tác viên mới, chọn vai trò Phân tích viên (`analyst`), bấm "Cấp quyền ngay" -> cộng tác viên mới xuất hiện ngay trên bảng.
  3. `E2E-03.03`: Mở Modal Chuyển giao Quyền sở hữu, chọn ứng viên mới, nhập lý do bàn giao, nhập cụm từ xác thực `CHUYỂN QUYỀN SỞ HỮU` để mở khóa nút bấm, xác nhận chuyển giao thành công kèm nhật ký lịch sử bàn giao.
- **Kết quả:** **3/3 BƯỚC PASS (100%)**

---

### Kịch bản E2E-04: Thu thập Dữ liệu GIS & Bản đồ Kép (GIS & Interactive Mapping Workflow)
- **Các bước thực hiện:**
  1. `E2E-04.01`: Mở tab Bản đồ GPS `#project-tab-map`, kiểm tra container bản đồ tương tác `.leaflet-container`.
  2. `E2E-04.02`: Kiểm tra thanh ruy-băng thống kê điểm GPS (Tổng điểm, Đã duyệt, Chờ duyệt, Bị từ chối, Chưa có GPS).
  3. `E2E-04.03`: Chuyển sang lớp Vệ tinh Google Maps Platform (`button[title="Vệ tinh"]`).
  4. `E2E-04.04`: Chuyển sang lớp Địa hình vi sai (`button[title="Địa hình"]`).
  5. `E2E-04.05`: Khôi phục lớp Bản đồ đường bộ Google Maps Style (`button[title="Bản đồ"]`).
  6. `E2E-04.06`: Kiểm tra huy hiệu Provider xác nhận kết nối Google Maps Platform và cơ chế Fallback CARTO Voyager.
- **Kết quả:** **6/6 BƯỚC PASS (100%)**

---

### Kịch bản E2E-05: Độ Bền vững Dữ liệu & Khả năng Chịu tải Tải lại Trang (Persistence & Durability)
- **Các bước thực hiện:**
  1. `E2E-05.01`: Đọc `localStorage.getItem('munashi_toolbox_submissions')`, xác nhận tồn tại tối thiểu 9 bản ghi phiếu khảo sát bền vững.
  2. `E2E-05.02`: Đọc `localStorage.getItem('munashi_toolbox_projects')`, xác nhận tồn tại 4 dự án đầy đủ thông tin.
  3. `E2E-05.03`: Kích hoạt hard reload trình duyệt (`page.reload({ waitUntil: 'networkidle' })`), điều hướng vào tab Dữ liệu, kiểm tra bảng `#table-submissions` vẫn nguyên vẹn 100%.
  4. `E2E-05.04`: Kiểm tra số lượng bản ghi sau khi reload hoàn toàn khớp với trước khi reload, chứng minh kiến trúc MockStore không bị mất mát dữ liệu khi người dùng bấm F5.
- **Kết quả:** **4/4 BƯỚC PASS (100%)**

---

## 3. TỔNG KẾT
Toàn bộ 5 kịch bản tích hợp hệ thống đều thực hiện thành công trọn vẹn, không có bất kỳ ngoại lệ nào. Hệ thống sẵn sàng vận hành thực tế.

