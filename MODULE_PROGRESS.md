# MODULE PROGRESS & UNIFIED TRACKING MATRIX — MUNASHI TOOLBOX

**Nguyên tắc:** Báo cáo thực tế, minh bạch, có bằng chứng kiểm chứng. Không công nhận COMPLETED nếu chưa chạy qua quy trình kiểm thử đầu cuối.

---

## 1. MA TRẬN TIẾN ĐỘ THỐNG NHẤT 15 MODULE (UNIFIED TRACKING MATRIX)

| Module ID & Tên Module | UI | API | Database | Logic | Test | Status | Bằng chứng nghiệm thu (Evidence / Notes) |
|---|---|---|---|---|---|---|---|
| **M00 — Audit & Architecture** | COMPLETED | COMPLETED | COMPLETED | COMPLETED | COMPLETED | **COMPLETED** | Hồ sơ M00, ERD, kiến trúc Phương án B, 10 file quản lý đã lập tại `F:\Toolbox` |
| **M01 — Authentication** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Login, Register, Forgot Password, TOTP MFA, API Tokens; 01_login_page.png |
| **M02 — User & Organization** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Quản lý tổ chức, chuyển đổi workspace, thành viên; 11_organizations_page.png |
| **M03 — Project Management** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Dashboard, Project List, Create/Clone Modal, Tab Container; 02_dashboard.png |
| **M04 — Form Builder Engine** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Canvas 20 câu hỏi, Skip logic modal, Schema validator, Deploy; 04_form_builder.png |
| **M05 — Data Collection** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Public Web Survey (`/forms/:id/fill`), Skip logic runtime, GPS capture; 10_public_survey.png |
| **M06 — OpenRosa / Offline** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI QR code đồng bộ KoboCollect, endpoint specs, sync guide; 03_project_overview.png |
| **M07 — Submission Management**| COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI DataTable, tìm kiếm, lọc, bulk approve/reject/delete, detail drawer; 05_submissions_table.png |
| **M08 — Permissions** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Collaborators list, modal cấp quyền (Admin, Editor, Analyst, Enumerator) |
| **M09 — Reports & Maps** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Bản đồ GIS Leaflet điểm Gia Lai (`06_map_view.png`), biểu đồ báo cáo (`07_reports.png`) |
| **M10 — Import / Export** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Tải về XLSX/CSV/GeoJSON, mô phỏng tiến trình Celery, lịch sử tải; 08_downloads.png |
| **M11 — Webhook & Integrations**| COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Quản lý webhook, bảo vệ SSRF, gửi payload test, drawer xem logs |
| **M12 — AI Processing** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI AI Studio audio player, Whisper STT transcript, dịch Anh-Việt; 09_ai_studio.png |
| **M13 — Audit Logs** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Dòng thời gian 100% đột biến dữ liệu, modal xem JSON diff; 12_audit_logs_page.png |
| **M14 — File Storage** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Upload ảnh hiện trường, tệp âm thanh, kiểm tra dung lượng & định dạng |
| **M15 — Billing & Admin** | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | UI Quản trị hệ thống, giám sát PostgreSQL, Redis, Celery, CPU/RAM; 14_admin_page.png |

---

## 2. QUY TRÌNH CHUYỂN TRẠNG THÁI (LIFECYCLE RULES)
- **NOT STARTED:** Chưa viết code hoặc cấu hình cho module.
- **FRONTEND READY:** Giao diện hoàn thiện 100%, thao tác tương tác đầy đủ, đã qua kiểm thử Playwright tự động, sẵn sàng để Codex kết nối API backend thực tế.
- **IN PROGRESS:** Đang triển khai code logic backend, migration hoặc API.
- **BLOCKED:** Bị tắc nghẽn do thiếu phụ thuộc hoặc rào cản môi trường.
- **TESTING:** Đã hoàn thành code và đang chạy bộ kiểm thử Unit/Integration/E2E.
- **COMPLETED:** Chỉ đạt được khi đáp ứng đầy đủ chu trình:
  **Người dùng thao tác → Frontend gửi API → Backend xử lý → Database lưu dữ liệu → Frontend hiển thị kết quả đúng chuẩn.**
