# MODULE INVENTORY & TECHNICAL SPECIFICATION — MUNASHI TOOLBOX

**Mục tiêu:** Thống kê chi tiết toàn bộ 15 module nghiệp vụ của Munashi Toolbox, bao gồm phạm vi frontend, backend, database và kiểm thử.  

---

## 1. BẢNG KIỂM KÊ 15 MODULE NGHIỆP VỤ (MODULE INVENTORY)

### Module 01: Authentication & Access Control
- **Mục tiêu:** Đăng ký, đăng nhập JWT, đăng xuất, đặt lại mật khẩu, xác thực email, quản lý phiên, TOTP MFA, API Tokens, Rate Limiting.
- **Frontend Components:** `LoginForm`, `RegisterForm`, `MfaSetupModal`, `PasswordResetForm`, `ApiTokenManager`.
- **Backend App:** `apps/authentication` (CustomUser, TokenService, MfaService, RateLimiterMiddleware).
- **Database Tables:** `users`, `sessions`, `api_tokens`.

### Module 02: User & Organization Management
- **Mục tiêu:** CRUD người dùng, CRUD tổ chức, phân quyền thành viên tổ chức, vai trò (Owner, Admin, Member), quản lý trạng thái tài khoản.
- **Frontend Components:** `OrganizationList`, `OrganizationDetail`, `MemberInviteModal`, `RoleBadge`.
- **Backend App:** `apps/accounts`.
- **Database Tables:** `organizations`, `organization_memberships`.

### Module 03: Project Management
- **Mục tiêu:** CRUD dự án, sao chép dự án, tìm kiếm, lọc, phân trang, lưu phiên bản, lưu trữ (Archive), chuyển giao quyền sở hữu.
- **Frontend Components:** `ProjectCard`, `ProjectFilters`, `CreateProjectModal`, `CloneProjectModal`.
- **Backend App:** `apps/projects`.
- **Database Tables:** `projects`, `project_collaborators`.

### Module 04: Form Builder Engine (Trọng tâm)
- **Mục tiêu:** Lưu cấu trúc biểu mẫu dạng JSON, hỗ trợ 20+ loại câu hỏi, groups, repeat groups, choices, XLSForm import/export, form validation, calculation, skip logic, required logic, choice filter, đa ngôn ngữ, deploy và preview.
- **Frontend Components:** `FormBuilderCanvas`, `QuestionEditorModal`, `LogicRuleBuilder`, `ChoiceListEditor`, `XlsformUploader`, `FormPreviewDrawer`.
- **Backend App:** `apps/forms` (Tích hợp `pyxform` Apache-2.0 biên dịch sang XForm XML W3C/ODK).
- **Database Tables:** `form_assets`, `form_versions`.

### Module 05: Data Collection
- **Mục tiêu:** Nhận web submission, xác thực submission, lưu payload JSONB linh hoạt, lưu tệp đính kèm, metadata (timestamps, UUID, device_id), kiểm tra trùng lặp (idempotency).
- **Frontend Components:** `WebSurveyRenderer`, `QuestionWidgetFactory`, `GpsCaptureWidget`, `MediaUploadWidget`, `OfflineSyncBanner`.
- **Backend App:** `apps/collection`.
- **Database Tables:** `submissions`, `submission_attachments`.

### Module 06: KoboCollect / OpenRosa & Offline Integration
- **Mục tiêu:** Triển khai giao thức OpenRosa v1.0 (`/formList`, `/submission`), xác thực thiết bị, hỗ trợ thu thập dữ liệu bằng ứng dụng KoboCollect / ODK Collect trên Android.
- **Backend App:** `apps/collection/openrosa` (XML parser, multipart form handler, MD5 checksum).
- **Tương thích:** 100% KoboCollect Android.

### Module 07: Submission Management
- **Mục tiêu:** Danh sách bảng dữ liệu, xem chi tiết, tìm kiếm, lọc theo câu hỏi, phân trang, sửa phiếu, xóa phiếu, thẩm định (approved, rejected), cập nhật hàng loạt (bulk update/delete).
- **Frontend Components:** `SubmissionsDataTable`, `SubmissionDetailDrawer`, `ValidationStatusDropdown`, `BulkActionToolbar`.
- **Backend App:** `apps/submissions`.
- **Database Tables:** `submissions`, `submission_validations`.

### Module 08: Permissions & Row-Level Access
- **Mục tiêu:** Phân quyền theo dự án, theo biểu mẫu, theo dòng dữ liệu (Row-Level Security), phân quyền người gửi (Data Collector) chỉ xem được dữ liệu của chính mình.
- **Backend App:** `apps/permissions` (DRF ObjectPermission classes, QuerySet filtering).
- **Database Tables:** `project_collaborators`.

### Module 09: Reports & Maps
- **Mục tiêu:** Thống kê tần suất, tỷ lệ câu trả lời, tiến độ theo thời gian, tích hợp PostGIS lập chỉ mục không gian GIST, xuất dữ liệu GeoJSON cho bản đồ nhiệt/điểm.
- **Frontend Components:** `DashboardCharts`, `SummaryTable`, `LeafletMapViewer`, `ClusterMarkerLayer`.
- **Backend App:** `apps/reports` (PostgreSQL Aggregations, ST_AsGeoJSON).

### Module 10: Import / Export Engine
- **Mục tiêu:** Xuất dữ liệu khảo sát ra file XLSX, CSV, GeoJSON, nén ZIP tệp đính kèm, xử lý tác vụ nền qua Celery cho các dự án lớn, tải file an toàn.
- **Frontend Components:** `ExportModal`, `ExportHistoryTable`, `DownloadProgressBar`.
- **Backend App:** `apps/exporters` (Celery background worker, `openpyxl`, `csv`).
- **Database Tables:** `export_jobs`.

### Module 11: Webhook & Integrations
- **Mục tiêu:** CRUD Webhook, sinh payload khi có submission mới, ký số HMAC-SHA256, tự động retry, nhật ký gửi, bảo vệ SSRF tuyệt đối.
- **Frontend Components:** `WebhookConfigForm`, `WebhookDeliveryLogModal`.
- **Backend App:** `apps/webhooks` (Celery dispatcher, SSRFGuard).
- **Database Tables:** `webhooks`, `webhook_deliveries`.

### Module 12: AI Processing Studio
- **Mục tiêu:** Chuyển đổi file ghi âm phỏng vấn thành văn bản (Speech-to-Text qua Whisper), dịch thuật, phân tích cảm xúc định tính, xem lại kết quả trước khi ghi vào phiếu.
- **Frontend Components:** `AudioTranscriptionPlayer`, `AiJobStatusBadge`, `ResultReviewModal`.
- **Backend App:** `apps/ai_engine` (Celery worker, tích hợp Whisper/Gemini).
- **Database Tables:** `ai_processing_jobs`.

### Module 13: Structured Audit Logs
- **Mục tiêu:** Ghi nhận mọi đột biến dữ liệu: đăng nhập, xem dữ liệu nhạy cảm, thay đổi form, chỉnh sửa/xóa phiếu khảo sát, phân quyền.
- **Frontend Components:** `AuditLogTimeline`, `DiffViewerModal`.
- **Backend App:** `apps/audit` (Django Signals, IP logging middleware).
- **Database Tables:** `audit_logs`.

### Module 14: File Storage & Media Management
- **Mục tiêu:** Tải lên ảnh, tệp âm thanh, kiểm tra Magic Bytes & MIME type thực tế, lưu trữ trên ổ đĩa / MinIO / S3, tạo Signed Download URL có thời hạn.
- **Frontend Components:** `SecureMediaViewer`, `DirectUploadButton`.
- **Backend App:** `apps/media_storage`.
- **Database Tables:** `submission_attachments`.

### Module 15: System Admin & Operational Monitoring
- **Mục tiêu:** Giám sát tài nguyên máy chủ, kiểm tra sức khỏe cơ sở dữ liệu, hàng đợi Redis, Celery workers, số lượng submissions toàn hệ thống.
- **Frontend Components:** `SystemHealthDashboard`, `MetricsSummaryCards`.
- **Backend App:** `apps/admin_ops`.

