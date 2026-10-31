# FEATURE COVERAGE & FUNCTIONAL PARITY MATRIX — MUNASHI TOOLBOX

**Mã tài liệu:** SPEC-COVERAGE-001  
**Phiên bản:** 2.0.0 (Post-Audit Edition)  
**Ngày lập:** 31/10/2026  

---

## 1. MA TRẬN ĐỘ BAO PHỦ 22 NHÓM TÍNH NĂNG KOBOTOOLBOX

| Nhóm Tính năng | Tính năng thành phần (Sub-features) | Triển khai Frontend | Phân loại Trạng thái | Yêu cầu Backend (Codex Sprint) | Yêu cầu Dịch vụ Ngoài |
|---|---|---|---|---|---|
| **1. Authentication** | Đăng nhập Email/Password | `LoginPage.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/auth/login/` (JWT) | Không |
| | Đăng ký tài khoản | `RegisterPage.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/auth/register/` | Email SMTP |
| | Quên mật khẩu | `ForgotPasswordPage.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/auth/forgot-password/`| Email SMTP |
| | Đặt lại mật khẩu | `ResetPasswordPage.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/auth/reset-password/` | Không |
| | Xác thực 2 bước TOTP MFA | `LoginPage.tsx`, `ProfilePage.tsx`| MOCK INTERACTIVE | `POST /api/v2/auth/mfa/verify/` | `pyotp` thư viện |
| | Quản lý API Tokens | `ProfilePage.tsx` | FRONTEND FUNCTIONAL | `GET/POST /api/v2/auth/tokens/` | Không |
| **2. Dashboard** | Chỉ số tổng quan dự án | `DashboardPage.tsx` | FRONTEND FUNCTIONAL | `GET /api/v2/projects/summary/` | Không |
| | Lọc trạng thái (Draft/Active/Archived) | `DashboardPage.tsx` | FRONTEND FUNCTIONAL | Query parameters | Không |
| | Tìm kiếm dự án theo tên | `DashboardPage.tsx` | FRONTEND FUNCTIONAL | Search query filter | Không |
| **3. Project Management** | Khởi tạo dự án mới | `CreateProjectModal` | MOCK INTERACTIVE | `POST /api/v2/projects/` | Không |
| | Sao chép / Nhân bản dự án | `CloneProjectModal` | MOCK INTERACTIVE | `POST /api/v2/projects/{id}/clone/`| Không |
| | Xóa dự án an toàn | `ProjectsListPage.tsx` | MOCK INTERACTIVE | `DELETE /api/v2/projects/{id}/` | Không |
| **4. Project Details** | Bố cục Tab Container 9 phân hệ | `ProjectDetailPage.tsx` | FRONTEND FUNCTIONAL | `GET /api/v2/projects/{id}/` | Không |
| | Hướng dẫn đồng bộ KoboCollect | `OverviewTab.tsx` | FRONTEND FUNCTIONAL | Cung cấp OpenRosa XML URL | KoboCollect Android |
| **5. Form Builder** | Thêm mới câu hỏi (20 loại) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/forms/{id}/questions/`| pyxform compile |
| | Chỉnh sửa nhãn, hint, required | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | `PUT /api/v2/forms/{id}/questions/{qid}`| Không |
| | Nhân bản câu hỏi (Clone) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | Cục bộ state + Save schema | Không |
| | Kéo thả đổi thứ tự (HTML5 DnD) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | `PUT /api/v2/forms/{id}/reorder/` | Không |
| | Nhóm câu hỏi (Group & Repeat) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | pyxform XML group mapping | Không |
| | Điều kiện rẽ nhánh (Skip Logic) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | XPath relevant expression | Không |
| | Biểu thức ràng buộc (Constraint) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | XPath constraint expression | Không |
| | Tính toán tự động (Calculation) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | Calculate formula expression | Không |
| | Bộ lọc danh sách (Choice Filter) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | Cascading filter expression | Không |
| | Thẩm định cú pháp (Validation) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | Schema linter API endpoint | Không |
| | Đổi ngôn ngữ canvas (VI/EN) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | Cục bộ state toggle | Không |
| | Nhập / Xuất tệp XLSForm (.xlsx) | `FormBuilderTab.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/forms/import-xlsform/`| openpyxl worker |
| **6. Form Preview** | Xem trước giao diện điền phiếu | `FormBuilderTab.tsx` (Drawer)| FRONTEND FUNCTIONAL | Trình mô phỏng Enketo cục bộ | Không |
| **7. Form Deployment** | Đặt tag phiên bản & phát hành | `FormBuilderTab.tsx` (Deploy)| MOCK INTERACTIVE | `POST /api/v2/forms/{id}/deploy/` | pyxform compile |
| **8. Data Collection** | Phiếu khảo sát web thực địa | `PublicSurveyPage.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/submissions/` | Không |
| | Động cơ Skip Logic thời gian thực| `PublicSurveyPage.tsx` | FRONTEND FUNCTIONAL | Evaluator biểu thức trên client | Không |
| | Bắt tọa độ GPS tự động | `PublicSurveyPage.tsx` | FRONTEND FUNCTIONAL | HTML5 Geolocation API | Thiết bị có GPS |
| | Tải ảnh hiện trường có preview | `PublicSurveyPage.tsx` | FRONTEND FUNCTIONAL | Multipart file upload | MinIO / S3 Storage |
| | Nhận diện Trực tuyến / Ngoại tuyến| `PublicSurveyPage.tsx` | FRONTEND FUNCTIONAL | `navigator.onLine` listener | Không |
| **9. Submission Mgmt** | Bảng dữ liệu câu trả lời (Table) | `DataSubmissionsTab.tsx` | FRONTEND FUNCTIONAL | `GET /api/v2/projects/{id}/submissions/` | PostGIS queries |
| | Sắp xếp theo cột (Sort) | `DataSubmissionsTab.tsx` | FRONTEND FUNCTIONAL | SQL ORDER BY | Không |
| | Phân trang dữ liệu (Pagination) | `DataSubmissionsTab.tsx` | FRONTEND FUNCTIONAL | DRF PageNumberPagination | Không |
| | Xem chi tiết 1 phiếu (Drawer) | `DataSubmissionsTab.tsx` | FRONTEND FUNCTIONAL | `GET /api/v2/submissions/{id}/` | Không |
| | Chỉnh sửa nội dung phiếu | `DataSubmissionsTab.tsx` | MOCK INTERACTIVE | `PATCH /api/v2/submissions/{id}/` | Audit log record |
| | Xóa phiếu / Xóa hàng loạt | `DataSubmissionsTab.tsx` | MOCK INTERACTIVE | `DELETE /api/v2/submissions/bulk-delete/`| Audit log record |
| **10. Data Validation**| Phê duyệt / Từ chối phiếu | `DataSubmissionsTab.tsx` | MOCK INTERACTIVE | `POST /api/v2/submissions/{id}/validate/`| Không |
| | Thao tác phê duyệt hàng loạt | `DataSubmissionsTab.tsx` | MOCK INTERACTIVE | `POST /api/v2/submissions/bulk-validate/`| Không |
| **11. Maps** | Hiển thị tọa độ trên Leaflet GIS | `MapViewTab.tsx` | FRONTEND FUNCTIONAL | `GET /api/v2/projects/{id}/geo-points/`| PostGIS ST_AsGeoJSON |
| | Phân màu ghim theo trạng thái duyệt| `MapViewTab.tsx` | FRONTEND FUNCTIONAL | Cục bộ Pin Renderer | Không |
| **12. Reporting** | Thống kê số lượng & tỷ lệ duyệt | `ReportsTab.tsx` | FRONTEND FUNCTIONAL | Aggregation queries | Không |
| | Biểu đồ tiến độ thu thập theo tuần| `ReportsTab.tsx` | FRONTEND FUNCTIONAL | Timeseries grouping queries | Không |
| | Phân bổ tỷ lệ cây trồng & nguồn nước| `ReportsTab.tsx` | FRONTEND FUNCTIONAL | JSONB frequency counting | Không |
| **13. Import / Export** | Cấu hình xuất XLSX, CSV, GeoJSON | `DownloadsTab.tsx` | FRONTEND FUNCTIONAL | `POST /api/v2/exports/` | Celery Background |
| | Mô phỏng tiến trình Celery nền | `DownloadsTab.tsx` | FRONTEND FUNCTIONAL | Celery Task State Polling | Redis Broker |
| **14. Form Library** | Mẫu biểu mẫu WASH, Nông nghiệp...| `FormLibraryPage.tsx` | FRONTEND FUNCTIONAL | Template library storage | Không |
| | Thư viện khối câu hỏi mẫu (Blocks)| `FormLibraryPage.tsx` | FRONTEND FUNCTIONAL | Question bank service | Không |
| | Khởi tạo dự án trực tiếp từ mẫu | `FormLibraryPage.tsx` | FRONTEND FUNCTIONAL | Project cloner pipeline | Không |
| **15. Sharing** | Quản lý danh sách cộng tác viên | `SharingTab.tsx` | MOCK INTERACTIVE | `GET/POST /api/v2/projects/{id}/collaborators/` | Row-Level Security |
| | 5 cấp độ vai trò truy cập | `SharingTab.tsx` | MOCK INTERACTIVE | DRF Object Permissions | Không |
| **16. Organization** | Chuyển đổi không gian nhóm | `OrganizationsPage.tsx` | MOCK INTERACTIVE | Tenant context middleware | Không |
| | Mời thành viên mới vào tổ chức | `OrganizationsPage.tsx` | MOCK INTERACTIVE | `POST /api/v2/orgs/{id}/members/` | SMTP Mailer |
| **17. Account Settings**| Đổi mật khẩu cá nhân | `ProfilePage.tsx` | MOCK INTERACTIVE | `POST /api/v2/auth/change-password/`| Không |
| | Bật/Tắt Google Authenticator TOTP | `ProfilePage.tsx` | MOCK INTERACTIVE | QR Code Generator API | pyotp |
| **18. Webhooks** | CRUD Webhook đẩy dữ liệu | `WebhooksTab.tsx` | FRONTEND FUNCTIONAL | `GET/POST /api/v2/projects/{id}/webhooks/` | Celery Dispatcher |
| | Kiểm tra bảo vệ an ninh SSRF | `WebhooksTab.tsx` | FRONTEND FUNCTIONAL | SSRF IP blocklist filter | Không |
| | Gửi payload kiểm thử (Test Event)| `WebhooksTab.tsx` | FRONTEND FUNCTIONAL | Dispatch test payload task | Không |
| **19. AI Processing** | Trình phát file ghi âm hiện trường| `AiStudioTab.tsx` | FRONTEND FUNCTIONAL | Media Streaming | Không |
| | Văn bản nhận diện tự động Whisper| `AiStudioTab.tsx` | MOCK INTERACTIVE | Whisper ASR worker API | Whisper AI / GPU |
| | Dịch tự động sang tiếng Anh | `AiStudioTab.tsx` | MOCK INTERACTIVE | Translation API / Gemini API | LLM Service |
| **20. Audit Logs** | Dòng thời gian truy vết hoạt động | `AuditLogsPage.tsx` | FRONTEND FUNCTIONAL | `GET /api/v2/audit/` | Signals Middleware |
| | So sánh khác biệt dữ liệu JSON | `AuditLogsPage.tsx` (Diff Modal)| FRONTEND FUNCTIONAL | JSON Diff Visualizer | Không |
| **21. Billing & Usage** | Bảng đo định mức Submissions/Storage| `BillingPage.tsx` | FRONTEND FUNCTIONAL | Usage meter aggregations | Không |
| | Bảng so sánh 3 gói dịch vụ | `BillingPage.tsx` | FRONTEND FUNCTIONAL | Subscription tiers config | Không |
| | Modal nâng cấp gói cước | `BillingPage.tsx` | FRONTEND FUNCTIONAL | Payment Gateway (Stripe/MoMo) | Payment Provider |
| | Lịch sử hóa đơn thanh toán | `BillingPage.tsx` | FRONTEND FUNCTIONAL | Invoices database query | PDF Generator |
| **22. Administration** | Giám sát PostgreSQL PostGIS | `AdminPage.tsx` | FRONTEND FUNCTIONAL | Health check endpoint | PostGIS DB |
| | Giám sát Redis & Celery Workers | `AdminPage.tsx` | FRONTEND FUNCTIONAL | Celery Ping / Redis Info | Redis & Celery |
| | Thước đo tải CPU/RAM/Dung lượng | `AdminPage.tsx` | FRONTEND FUNCTIONAL | Server telemetry | psutil Linux |

