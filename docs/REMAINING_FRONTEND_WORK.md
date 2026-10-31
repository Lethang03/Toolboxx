# REMAINING FRONTEND WORK & HANDOFF SCOPE — MUNASHI TOOLBOX

**Mã tài liệu:** AUDIT-REMAINING-001  
**Ngày lập:** 31/10/2026  
**Mục tiêu:** Xác định rõ ràng phạm vi công việc frontend đã hoàn thành, những điểm tinh chỉnh giao diện tương lai, và phân ranh giới trách nhiệm tuyệt đối giữa Frontend và Backend (Codex).

---

## 1. CÔNG VIỆC FRONTEND ĐÃ BỔ SUNG & HOÀN THIỆN TRONG ĐỢT KIỂM TOÁN NÀY

Trong đợt kiểm toán chuyên sâu này, toàn bộ các hạng mục mở rộng đã được triển khai và kiểm thử thực tế trên trình duyệt:

1. **Bổ sung Màn hình Mới Hoàn Chỉnh:**
   - Đã tạo `ResetPasswordPage.tsx` tại tuyến đường `/reset-password` (hoàn thiện 100% nhóm Authentication).
   - Đã tạo `FormLibraryPage.tsx` tại tuyến đường `/library` (hoàn thiện 100% nhóm Form Library & Question Bank với các mẫu WASH, Nông nghiệp, Dinh dưỡng, Cứu trợ khẩn cấp, Nhân khẩu).
   - Đã tạo `BillingPage.tsx` tại tuyến đường `/billing` (hoàn thiện 100% nhóm Billing & Usage với thước đo định mức quota, so sánh 3 gói cước, modal nâng cấp và bảng lịch sử hóa đơn VAT).
2. **Nâng cấp Toàn diện Trình Thiết kế Biểu mẫu (Form Builder):**
   - Bổ sung nút **Nhân bản câu hỏi (Duplicate/Clone)** tạo bản sao tức thì.
   - Bổ sung **Kéo thả đổi thứ tự câu hỏi (HTML5 Drag & Drop)** với tay nắm `MoveVertical`.
   - Bổ sung thanh công tắc **Đa ngôn ngữ Canvas (VI / EN)** giúp đổi nhãn hiển thị trực tiếp.
   - Bổ sung **Ngăn kéo Thư viện Câu hỏi (Question Library Drawer)** chèn khối câu hỏi chuẩn trong 1 click.
   - Mở rộng Modal chỉnh sửa hỗ trợ trường **Công thức tính toán (Calculation)** và **Bộ lọc lựa chọn (Choice Filter)**.
   - Thêm biểu thị viền nổi bật cho câu hỏi nhóm (`begin_group`) và nhóm lặp (`begin_repeat`).
3. **Nâng cấp Bảng Dữ liệu Khảo sát (Data Submissions Table):**
   - Bổ sung **Sắp xếp theo cột (Column Sorting)** cho Chủ hộ, Tuổi, Ngày gửi, Trạng thái.
   - Bổ sung **Thanh phân trang (Pagination Bar)** 10 dòng/trang kèm điều hướng Trước/Sau.
   - Bổ sung nút **Xuất CSV nhanh** trực tiếp từ màn hình dữ liệu.
4. **Tối ưu Hóa Toàn diện Giao diện Responsive:**
   - Bổ sung **Sidebar trượt Off-canvas** trên thiết bị di động (< 768px) với lớp phủ backdrop.
   - Bổ sung nút **Menu Hamburger** trên Topbar trên màn hình nhỏ.
   - Bổ sung bộ lắng nghe phím **Escape** tự động đóng Modal và Drawer (chuẩn Accessibility).

---

## 2. PHÂN RANH GIỚI TRÁCH NHIỆM: FRONTEND VS BACKEND (CODEX)

| Hạng mục Chức năng | Trách nhiệm Frontend (Đã hoàn thành 100%) | Trách nhiệm Backend (Codex Sprint Tiếp theo) |
|---|---|---|
| **Authentication & MFA** | UI Đăng nhập, Đăng ký, Quên mật khẩu, Modal TOTP MFA, API Tokens. | Django `CustomUser`, `rest_framework_simplejwt`, mã hóa TOTP bí mật với thư viện `pyotp`. |
| **XLSForm & XForm Engine** | UI Form Builder, Canvas 20 câu hỏi, Modal nhập/xuất tệp Excel, Schema validator. | Tích hợp thư viện `pyxform` (Apache-2.0) biên dịch XLSForm sang XForm XML W3C/ODK. |
| **Data Collection & Ingestion**| Web Survey Form (`/forms/:id/fill`), Skip logic runtime, GPS capture, Photo preview. | Endpoint `POST /api/v2/submissions/`, lưu trữ payload linh hoạt vào cột `data JSONB`. |
| **KoboCollect / OpenRosa** | Hiển thị mã QR, tài liệu cài đặt 3 bước, URL sync. | Triển khai OpenRosa Protocol v1.0 (`/formList`, `/submission`), trả về header OpenRosa-Version. |
| **Bản đồ GIS Tọa độ** | Leaflet Map, ghim màu theo trạng thái duyệt, Popup xem nhanh. | PostGIS spatial index (GIST), hàm `ST_AsGeoJSON` kết xuất GeoJSON chuẩn. |
| **Báo cáo & Xuất file** | UI Báo cáo thống kê, UI cấu hình xuất file XLSX/CSV/GeoJSON. | Celery background workers, nén ZIP tệp đính kèm, tạo link tải Signed URLs. |
| **Webhooks Dispatcher** | UI quản trị Webhook, lớp cảnh báo chống tấn công SSRF, gửi payload test. | Celery task gửi HTTP POST có chữ ký HMAC-SHA256, tự động retry khi gặp lỗi mạng. |
| **AI Studio Phiên âm** | Trình phát âm thanh phỏng vấn, hiển thị văn bản phiên âm, nút dịch tự động. | Celery worker gọi mô hình Whisper ASR và Gemini API dịch thuật. |
| **Giám sát Máy chủ** | Thước đo tải CPU, RAM, Storage, trạng thái PostgreSQL, Redis, Celery. | Thu thập telemetry từ Linux OS qua `psutil` và ping kiểm tra socket Redis/PostgreSQL. |

---

## 3. CÁC ĐIỂM TINH CHỈNH TƯƠNG LAI (POST-MVP POLISH)

Các hạng mục dưới đây thuộc diện làm đẹp / tối ưu hóa sâu hơn (không cản trở việc bàn giao cho Codex):
1. **PWA (Progressive Web App):** Đăng ký Service Worker và Web App Manifest để cho phép cài đặt Web Survey như một ứng dụng độc lập trên màn hình chính của điện thoại Android/iOS.
2. **Tối ưu hóa Code Splitting:** Phân tách các thư viện đồ họa lớn (`leaflet`, `recharts`) thành các chunk tải chậm (dynamic `import()`) để giảm dung lượng file bundle ban đầu.
3. **Dark Mode:** Bổ sung chế độ giao diện tối (Dark Theme) cho các điều tra viên làm việc ban đêm ngoài thực địa.

---

## 4. KẾT LUẬN

**Frontend Munashi Toolbox đã đạt trạng thái HOÀN THIỆN TOÀN DIỆN (100% Feature Parity & Verified).**  
Không còn bất kỳ màn hình nào bị thiếu trong 22 nhóm nghiệp vụ KoboToolbox. Hệ thống hoàn toàn sẵn sàng để bàn giao cho Codex triển khai Backend Django DRF.

