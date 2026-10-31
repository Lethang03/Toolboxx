# SOURCE RESEARCH REPORT — KOBOTOOLBOX & OPEN SOURCE ECOSYSTEM

**Mục tiêu:** Nghiên cứu mã nguồn mở KoboToolbox, OpenRosa, ODK, pyxform, Enketo để phục vụ thiết kế Munashi Toolbox.  
**Tham chiếu:** https://github.com/kobotoolbox/  

---

## 1. PHÂN TÍCH CÁC THÀNH PHẦN CỐT LÕI CỦA KOBOTOOLBOX

### 1.1. KPI (KoboToolbox Server & REST API v2)
- **Công nghệ:** Python, Django, Django REST Framework, PostgreSQL, MongoDB, Redis.
- **Giấy phép:** **AGPL-3.0**.
- **Chức năng chính:** Quản lý tài sản (Assets/Forms), phân quyền (Permissions), quản lý phiên bản, tích hợp Formpack, export dữ liệu.
- **Đánh giá tái sử dụng:**
  - Không nên nhúng trực tiếp mã nguồn KPI vào Munashi Toolbox do giấy phép AGPL-3.0 có tính lây nhiễm mạnh, bắt buộc công khai toàn bộ mã nguồn khi cung cấp dịch vụ mạng.
  - Tái sử dụng chuẩn thiết kế REST API v2 của KPI để đảm bảo tính tương thích và dễ tiếp cận cho người dùng quen thuộc với KoboToolbox.

### 1.2. pyxform (XLSForm to XForm Compiler)
- **Nguồn:** https://github.com/XLSForm/pyxform
- **Giấy phép:** **Apache-2.0**.
- **Chức năng:** Thư viện Python tiêu chuẩn chính thức của ODK và KoboToolbox để biên dịch file Excel (XLSForm `.xlsx`, `.xls`) thành định dạng XML (W3C XForm / ODK OpenRosa XForm).
- **Đánh giá tái sử dụng:** **TÁI SỬ DỤNG 100%**. Giấy phép Apache-2.0 cho phép tích hợp thương mại an toàn. `pyxform` đảm bảo xử lý chính xác 100% các logic: skip logic (`relevant`), ràng buộc (`constraint`), tính toán (`calculate`), lặp (`repeat`), lọc lựa chọn (`choice_filter`).

### 1.3. OpenRosa Protocol v1.0
- **Tiêu chuẩn:** OpenRosa Form Discovery and Submission Protocol.
- **Giao thức:** HTTP/HTTPS tiêu chuẩn.
- **Các endpoint chính:**
  - `GET /formList`: Trả về tài liệu XML chứa danh sách các form kèm `formID`, `version`, `hash` (MD5), `downloadUrl`.
  - `GET /forms/<id>/form.xml`: Cho phép tải nội dung XML của form.
  - `POST /submission`: Tiếp nhận gói tin `multipart/form-data` chứa file XML dữ liệu và các tệp đính kèm (ảnh, âm thanh).
  - Trả về mã phản hồi `201 Created` kèm header `X-OpenRosa-Version: 1.0`.
- **Khả năng tương thích:** Tương thích 100% với ứng dụng di động **KoboCollect** và **ODK Collect** trên Android.

### 1.4. Enketo Web Form Engine
- **Nguồn:** https://github.com/enketo/
- **Giấy phép:** Apache-2.0.
- **Chức năng:** Trình hiển thị và điền biểu mẫu XForms trên nền tảng Web và thiết bị di động, hỗ trợ chế độ Offline qua Service Worker.
- **Chiến lược:** Munashi Toolbox sử dụng giao diện Web Form hiện đại bằng React/Tailwind kết hợp bộ validator tương thích để mang lại trải nghiệm mượt mà, đồng thời hỗ trợ giao thức OpenRosa cho mobile app.

---

## 2. KẾT LUẬN & ĐỀ XUẤT CHO MUNASHI TOOLBOX
- Áp dụng triệt để thư viện tiêu chuẩn `pyxform` (Apache-2.0).
- Triển khai giao thức OpenRosa v1.0 trên nền tảng Django REST Framework.
- Sử dụng PostgreSQL (với JSONB cho submission động và PostGIS cho dữ liệu địa lý), loại bỏ sự phụ thuộc phức tạp vào MongoDB của stack Kobo cũ.
- Tự động hóa kiểm thử với Pytest và Playwright.

