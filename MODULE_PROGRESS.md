# MODULE PROGRESS & UNIFIED TRACKING MATRIX — MUNASHI TOOLBOX

**Nguyên tắc:** Báo cáo thực tế, minh bạch, có bằng chứng kiểm chứng. Không công nhận COMPLETED nếu chưa chạy qua quy trình kiểm thử đầu cuối.

---

## 1. MA TRẬN TIẾN ĐỘ THỐNG NHẤT 22 NHÓM TÍNH NĂNG (UNIFIED TRACKING MATRIX)

| Mã Nhóm | Tên Nhóm Nghiệp vụ (KoboToolbox Equivalence) | UI | API | Database | Logic | Test (Playwright) | Status | Bằng chứng nghiệm thu (Evidence / Notes) |
|---|---|---|---|---|---|---|---|---|
| **CAT-01** | Authentication & Security | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Login, Register, Forgot/Reset Password, TOTP MFA, API Tokens; `cat01_login.png`, `cat01_reset_password.png` |
| **CAT-02** | Dashboard & Global Overview | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Thống kê dự án, phân loại trạng thái, modal tạo mới, modal nhân bản (Clone); `cat02_dashboard.png` |
| **CAT-03** | Project Management | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Bảng danh sách dự án đầy đủ, bộ lọc trạng thái, tìm kiếm, modal xóa có xác nhận; `cat03_projects_list.png` |
| **CAT-04** | Project Details & Master Tabs | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Container 9 tabs chức năng, thẻ tóm tắt trạng thái dự án; `03_project_overview.png` |
| **CAT-05** | Form Builder Engine | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | 20 loại câu hỏi, Kéo thả (Drag & Drop), Nhân bản (Clone), Song ngữ VI/EN, Skip/Validation logic; `cat05_edit_question_modal.png` |
| **CAT-06** | Form Preview | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Drawer xem trước điền biểu mẫu trực tiếp trên cả Desktop và Mobile; `cat06_form_preview_drawer.png` |
| **CAT-07** | Form Deployment & Versioning | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Modal phát hành biểu mẫu, nâng số hiệu phiên bản, ghi chú thay đổi; Toast & State updated |
| **CAT-08** | Data Collection (Web Enketo) | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Phiếu khảo sát công khai `/forms/:id/fill`, Skip logic runtime, GPS capture thực tế, Upload ảnh; `cat08_data_collection_skip_logic.png` |
| **CAT-09** | Submission Management | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Bảng dữ liệu phiếu, sắp xếp cột, phân trang 10 phiếu/trang, tìm kiếm, Drawer chi tiết, Modal sửa; `cat09_submission_detail_drawer.png` |
| **CAT-10** | Data Validation | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Thao tác chọn nhiều phiếu (Bulk Actions), Duyệt hàng loạt, Từ chối hàng loạt, Xóa hàng loạt; Status badge & Audit log |
| **CAT-11** | Maps & GIS Geolocation | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Bản đồ Leaflet GIS hiển thị điểm khảo sát thực địa Gia Lai, Popup chi tiết, Pin màu theo trạng thái; `cat11_leaflet_gis_map.png` |
| **CAT-12** | Reporting & Analytics | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Thống kê số lượng, tỷ lệ duyệt, biểu đồ phân bổ trạng thái, tiến độ theo tuần, cơ cấu cây trồng; `cat12_reports.png` |
| **CAT-13** | Import / Export | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Tùy chọn định dạng tệp (XLSX, CSV, GeoJSON), nhãn VI/XML, mô phỏng Celery, lịch sử tải về; `cat13_downloads_export.png` |
| **CAT-14** | Form Library & Question Bank | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Màn hình `/library`, thư viện mẫu WASH/Agri/Health/Emergency, Modal xem trước, Tạo dự án 1-click; `cat14_form_library.png` |
| **CAT-15** | Sharing & Permissions | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Danh sách cộng tác viên, 5 cấp bậc vai trò, Modal thêm thành viên, Xóa thành viên; `cat15_sharing_permissions.png` |
| **CAT-16** | Organization Management | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Danh sách tổ chức, thẻ chuyển đổi workspace, thống kê dự án & thành viên, Modal tạo tổ chức; `cat16_organizations.png` |
| **CAT-17** | Account Settings & Security | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Màn hình `/profile`, đổi mật khẩu, quét mã QR kích hoạt TOTP MFA, quản lý danh sách API Tokens; `cat17_profile_account_settings.png` |
| **CAT-18** | REST Services / Webhook | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Quản lý webhook, bảo vệ SSRF, gửi thử payload (Test Delivery), Drawer xem nhật ký HTTP logs; `cat18_webhooks.png` |
| **CAT-19** | AI Processing Studio | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Trình phát audio phỏng vấn, nhận diện giọng nói Whisper ASR, dịch tự động Anh-Việt, lưu vào phiếu; `cat19_ai_studio.png` |
| **CAT-20** | Structured Audit Logs | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Dòng thời gian 100% sự kiện hệ thống, bộ lọc loại hành động, Modal xem khác biệt dữ liệu JSON diff; `cat20_audit_logs.png` |
| **CAT-21** | Billing & Resource Usage | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Màn hình `/billing`, đồng hồ đo hạn mức tài nguyên (submissions, storage, projects), Modal nâng cấp gói; `cat21_billing_usage.png` |
| **CAT-22** | Administration & System Ops | COMPLETED | PENDING | PENDING | COMPLETED (Mock) | COMPLETED | **FRONTEND READY** | Màn hình `/admin`, giám sát trạng thái PostgreSQL, Redis, Celery, Nginx, CPU/RAM, Dọn cache hệ thống; `cat22_administration.png` |

---

## 2. QUY TRÌNH CHUYỂN TRẠNG THÁI (LIFECYCLE RULES)
- **NOT STARTED:** Chưa viết code hoặc cấu hình cho module.
- **FRONTEND READY:** Giao diện hoàn thiện 100%, thao tác tương tác đầy đủ, đã qua kiểm thử Playwright tự động, sẵn sàng để Codex kết nối API backend thực tế.
- **IN PROGRESS:** Đang triển khai code logic backend, migration hoặc API.
- **BLOCKED:** Bị tắc nghẽn do thiếu phụ thuộc hoặc rào cản môi trường.
- **TESTING:** Đã hoàn thành code và đang chạy bộ kiểm thử Unit/Integration/E2E.
- **COMPLETED:** Chỉ đạt được khi đáp ứng đầy đủ chu trình:
  **Người dùng thao tác → Frontend gửi API → Backend xử lý → Database lưu dữ liệu → Frontend hiển thị kết quả đúng chuẩn.**
