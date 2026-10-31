# MODULE PROGRESS & UNIFIED TRACKING MATRIX — MUNASHI TOOLBOX

**Nguyên tắc:** Báo cáo thực tế, minh bạch, có bằng chứng kiểm chứng. Không công nhận COMPLETED nếu chưa chạy qua quy trình kiểm thử đầu cuối.

---

## 1. MA TRẬN TIẾN ĐỘ THỐNG NHẤT 15 MODULE (UNIFIED TRACKING MATRIX)

| Module ID & Tên Module | UI | API | Database | Logic | Test | Status | Bằng chứng nghiệm thu (Evidence / Notes) |
|---|---|---|---|---|---|---|---|
| **M00 — Audit & Architecture** | COMPLETED | COMPLETED | COMPLETED | COMPLETED | COMPLETED | **COMPLETED** | Hồ sơ M00, ERD, kiến trúc Phương án B, 10 file quản lý đã lập tại `F:\Toolbox` |
| **M01 — Authentication** | IN PROGRESS | IN PROGRESS | IN PROGRESS | IN PROGRESS | IN PROGRESS | **IN PROGRESS** | Đang dựng model CustomUser, JWT, TOTP MFA, Token Auth |
| **M02 — User & Organization** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Kế hoạch triển khai sau M01 |
| **M03 — Project Management** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Kế hoạch triển khai sau M02 |
| **M04 — Form Builder Engine** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Tích hợp thư viện pyxform, biên dịch XLSForm sang XForm XML |
| **M05 — Data Collection** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Ingestion pipeline nhận Web Submission và lưu JSONB payload |
| **M06 — OpenRosa / Offline** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Cung cấp /openrosa/formList và /openrosa/submission cho KoboCollect |
| **M07 — Submission Management**| NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | CRUD, lọc, tìm kiếm, duyệt phiếu, bulk update/delete |
| **M08 — Permissions** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Phân quyền cộng tác viên theo hàng và cấp độ biểu mẫu |
| **M09 — Reports & Maps** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Thống kê số liệu, tích hợp PostGIS xuất GeoJSON bản đồ |
| **M10 — Import / Export** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Background workers Celery xuất tệp XLSX/CSV/GeoJSON |
| **M11 — Webhook & Integrations**| NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Webhook dispatcher với chữ ký HMAC và lớp chắn bảo vệ SSRF |
| **M12 — AI Processing** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Pipeline Whisper nhận diện giọng nói phỏng vấn, dịch tự động |
| **M13 — Audit Logs** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Ghi nhận chi tiết mọi đột biến dữ liệu và lịch sử đăng nhập |
| **M14 — File Storage** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Quản lý tệp đính kèm với MIME validation và Signed URLs |
| **M15 — Billing & Admin** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | **NOT STARTED** | Metrics giám sát tài nguyên máy chủ và trạng thái worker |

---

## 2. QUY TRÌNH CHUYỂN TRẠNG THÁI (LIFECYCLE RULES)
- **NOT STARTED:** Chưa viết code hoặc cấu hình cho module.
- **IN PROGRESS:** Đang triển khai code logic, migration hoặc API.
- **BLOCKED:** Bị tắc nghẽn do thiếu phụ thuộc hoặc rào cản môi trường.
- **TESTING:** Đã hoàn thành code và đang chạy bộ kiểm thử Unit/Integration/E2E.
- **COMPLETED:** Chỉ đạt được khi đáp ứng đầy đủ chu trình:
  **Người dùng thao tác → Frontend gửi API → Backend xử lý → Database lưu dữ liệu → Frontend hiển thị kết quả đúng chuẩn.**
