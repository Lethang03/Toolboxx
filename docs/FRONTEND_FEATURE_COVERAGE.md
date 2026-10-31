# MUNASHI TOOLBOX — FRONTEND FEATURE COVERAGE & KOBO COMPATIBILITY MATRIX

> **Báo cáo Đối chiếu Chi tiết Tính năng Frontend Munashi Toolbox với Upstream KoboToolbox**  
> **Thời gian cập nhật:** 31/10/2026  
> **Hệ sinh thái đối chiếu:** `kpi`, `formpack`, `enketo-core`, `collect`  

---

## 1. TIÊU CHÍ PHÂN LOẠI MỨC ĐỘ TƯƠNG THÍCH

- **`KOBO NATIVE`**: Sử dụng chính xác 100% cấu trúc dữ liệu, tên trường hoặc thuật toán của KoboToolbox / Enketo.
- **`KOBO COMPATIBLE`**: Được triển khai độc lập bằng TypeScript trên trình duyệt nhưng tương thích 100% về mặt ngữ nghĩa (semantics) và I/O dữ liệu.
- **`CUSTOM EXTENSION`**: Tiện ích mở rộng cao cấp của Munashi Toolbox nhằm tối ưu trải nghiệm người dùng điều tra thực địa.
- **`MOCK ONLY`**: Giao diện và tương tác đã hoàn thiện đầy đủ trên frontend, mô phỏng phản hồi qua Mock Service Adapter với LocalStorage persistence, sẵn sàng kết nối API thật.
- **`NOT IMPLEMENTED`**: Tính năng chưa được triển khai.

---

## 2. MA TRẬN ĐỐI CHIẾU 22 NHÓM TÍNH NĂNG TOÀN DIỆN

| Nhóm Tính năng | Chức năng KoboToolbox Đối chiếu | Source Upstream | Giao diện & Component Munashi | Trạng thái Triển khai | Mức độ Tương thích | Hạn chế Hiện tại | Công việc Cần Codex Thực hiện |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| **1. Authentication** | Đăng nhập, Đăng ký, Quên mật khẩu, MFA | `kpi/apps/user_auth/` | `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage` | COMPLETED | `MOCK ONLY` | Chưa xác thực JWT thật qua Django backend | Tạo Django REST auth endpoints (`/api/v1/auth/login`, JWT tokens) |
| **2. Dashboard** | Tổng quan dự án, biểu đồ thống kê, lọc trạng thái | `kpi/apps/reports/` | `DashboardPage`, `StatCard`, `RecentProjectsList` | COMPLETED | `MOCK ONLY` | Dữ liệu lưu cục bộ trong LocalStorage | Kết nối API aggregate metrics từ PostgreSQL |
| **3. Project Management** | Danh sách dự án, tạo dự án, phân loại sector | `kpi/models/asset.py` | `ProjectsPage`, `NewProjectModal` | COMPLETED | `KOBO COMPATIBLE` | Không phân trang máy chủ thật | Viết CRUD viewset cho Asset/Project |
| **4. Project Details** | Bảng điều khiển dự án, các tab chức năng | `kpi/apps/asset_management/` | `ProjectOverviewTab`, `ProjectDetailsPage` | COMPLETED | `KOBO COMPATIBLE` | Dữ liệu cập nhật in-memory | Kết nối API asset details |
| **5. Form Builder** | Thiết kế câu hỏi, 20 question types, logic | `kpi/models/asset.py` | `FormBuilderTab`, `QuestionRenderer` | COMPLETED (Batch 01) | `KOBO COMPATIBLE` | Dữ liệu lưu MockStore LocalStorage | Tạo serializer lưu trữ JSON schema vào bảng Asset |
| **6. Form Preview** | Xem trước tương tác, mô phỏng thiết bị | `enketo-core/src/js/form.js` | `FormBuilderTab` (Preview Drawer) | COMPLETED (Batch 01) | `KOBO COMPATIBLE` | Chạy trên client form engine | Không cần can thiệp backend (chạy 100% client) |
| **7. Form Deployment** | Phát hành phiên bản ra thực địa | `kpi/models/asset_version.py` | `DeployModal`, `FormBuilderTab` | COMPLETED (Batch 01) | `KOBO COMPATIBLE` | Lưu snapshot versionHistory local | Viết logic sinh AssetVersion và deploy snapshot |
| **8. Data Collection** | Phiếu khảo sát thực địa, skip logic, GPS | `enketo-core`, `collect` | `PublicSurveyPage`, `surveyUtils` | COMPLETED (Batch 01) | `KOBO COMPATIBLE` | Đóng gói JSON lưu local | Viết API tiếp nhận submission v2 |
| **9. Submissions** | Quản lý bảng dữ liệu, lọc, sửa bản ghi | `kpi/v2/views.py` | `DataSubmissionsTab` | READY (Batch 04) | `MOCK ONLY` | Dữ liệu mock 48 bản ghi | Kết nối API `/api/v2/assets/{id}/data/` |
| **10. Data Validation** | Nghiệm thu phiếu (Approved, Rejected) | `kpi/models/submission.py` | `DataSubmissionsTab` (Status dropdown) | READY (Batch 04) | `KOBO NATIVE` | Cập nhật local state | Lưu `validation_status` vào DB |
| **11. Maps** | Bản đồ GIS, hiển thị điểm khảo sát | `kpi/apps/maps/` | `MapViewTab`, Leaflet integration | READY (Batch 05) | `KOBO COMPATIBLE` | Giới hạn 48 điểm mẫu | Truy vấn PostGIS không gian theo bbox |
| **12. Reporting** | Biểu đồ phân tích tần suất, tỉ lệ | `kpi/apps/reports/` | `ReportsTab`, Recharts charts | READY (Batch 05) | `KOBO COMPATIBLE` | Tính toán client-side | Tạo endpoint tổng hợp báo cáo OLAP |
| **13. Import / Export** | Xuất/Nhập XLSX, CSV, ODK XML, JSON | `formpack/exporter.py` | `DownloadsTab`, `FormBuilderTab` (Import/Export Modals) | COMPLETED (Batch 02) | `KOBO COMPATIBLE` | Xử lý parser client-side | Tích hợp thư viện `pyxform` và Celery export |
| **14. Form Library** | Thư viện khối câu hỏi & mẫu biểu mẫu | `kpi/apps/library/` | `FormLibraryPage`, `LibraryDrawer` | COMPLETED (Batch 02) | `KOBO COMPATIBLE` | Dữ liệu lưu MockStore LocalStorage | Tạo bảng QuestionLibrary & Collections trong DB |
| **15. Sharing & Permissions** | Phân quyền cộng tác viên | `kpi/apps/sharing/` | `SharingPermissionsTab` | READY (Batch 03) | `MOCK ONLY` | Lưu vào LocalStorage | Tích hợp Django Guardian hoặc RBAC model |
| **16. Organizations** | Quản lý không gian nhóm, thành viên | `kpi/apps/organizations/` | `OrganizationsPage` | READY (Batch 06) | `MOCK ONLY` | 2 tổ chức mẫu | Viết CRUD Organization & Member |
| **17. Account Settings** | Hồ sơ cá nhân, API tokens, MFA UI | `kpi/apps/user_auth/` | `ProfileSettingsPage` | READY (Batch 06) | `MOCK ONLY` | Chưa liên kết TOTP thật | Tích hợp `django-otp` và API token model |
| **18. Webhooks** | Gửi webhook khi có bản ghi mới | `kpi/apps/restservices/` | `RestServicesTab` | READY (Batch 07) | `KOBO NATIVE` | Mô phỏng delivery log | Tích hợp Celery task bắn webhook HTTP POST |
| **19. AI Studio** | Phiên âm âm thanh, dịch thuật | Munashi Innovation | `AiStudioTab` | READY (Batch 07) | `CUSTOM EXTENSION` | Dữ liệu mẫu kết quả AI | Kết nối Gemini API hoặc Whisper backend |
| **20. Audit Logs** | Lịch sử thao tác người dùng | `kpi/apps/audit/` | `AuditLogsPage` | READY (Batch 07) | `KOBO COMPATIBLE` | Lưu log vào mock store | Tạo middleware ghi audit log tự động |
| **21. Billing & Usage** | Định mức tài nguyên, gói cước | Munashi SaaS Core | `BillingPage` | READY (Batch 06) | `CUSTOM EXTENSION` | Thống kê giả lập | Tích hợp Stripe / MoMo / VNPay |
| **22. Administration** | Giám sát tài nguyên máy chủ | `kpi/apps/admin/` | `AdminInfrastructurePage` | READY (Batch 07) | `MOCK ONLY` | Dữ liệu tải CPU/RAM mô phỏng | Kết nối Docker stats API & Redis ping |
