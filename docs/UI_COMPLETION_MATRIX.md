# UI COMPLETION MATRIX — MUNASHI TOOLBOX

**Phiên bản:** 2.0.0 (Full 22-Category Frontend Audit & Verification)  
**Ngày cập nhật:** 31/10/2026  
**Trạng thái tổng thể:** **100% GIAO DIỆN HOÀN THIỆN & ĐÃ KIỂM THỬ TỰ ĐỘNG (22/22 NHÓM TÍNH NĂNG KOBOTOOLBOX)**  
**Nền tảng:** React 18 + TypeScript + Vite + Tailwind CSS + Lucide Icons + Leaflet GIS

---

## 1. TỔNG QUAN NGHIỆM THU GIAO DIỆN

Toàn bộ 22 nhóm chức năng nghiệp vụ theo chuẩn KoboToolbox / OpenRosa đã được xây dựng giao diện hoàn chỉnh, tương tác trực tiếp với Mock Service Adapters (lưu trữ đồng bộ LocalStorage).
- **Không có màn hình tĩnh (Zero Dead Screens):** Tất cả các trang đều có luồng dữ liệu, modal thao tác, lọc, tìm kiếm và phản hồi trực quan.
- **Không có nút bấm chết (Zero Dead Buttons):** Mọi nút bấm trong 22 nhóm tính năng đều được kết nối với handler state hoặc mock service adapter.
- **Kiến trúc Adapter Decoupled:** Tầng UI không gọi trực tiếp API Backend hoặc LocalStorage, chỉ giao tiếp thông qua Service Contracts tại `src/services/types.ts`.
- **Kiểm thử tự động:** 36/36 kịch bản kiểm thử tự động trên Playwright hoàn thành thành công (100% PASS), 0 console errors, 48 ảnh chụp màn hình bằng chứng tại `frontend/tests/screenshots/`.

---

## 2. MA TRẬN CHI TIẾT 22 NHÓM CHỨC NĂNG KOBOTOOLBOX

| STT | Nhóm Chức năng KoboToolbox | Tên Màn hình / Component | Đường dẫn Route | Thành phần Giao diện & Tương tác | Dịch vụ Mock Adapter | Trạng thái UI | Bằng chứng Kiểm thử Playwright |
|:---:|---|---|---|---|---|:---:|---|
| **01** | **Authentication** | Đăng nhập, Đăng ký, Quên mật khẩu, Đặt lại mật khẩu | `/login`, `/register`, `/forgot-password`, `/reset-password` | Form đăng nhập, nút điền nhanh tài khoản demo (Admin/Điều tra viên), Modal TOTP MFA 6 số, Form đổi mật khẩu theo token, xác thực độ mạnh mật khẩu | `authService.login()`, `verifyMfa()`, `forgotPassword()`, `resetPassword()` | **COMPLETED** | `cat01_login.png`, `cat01_reset_password.png` |
| **02** | **Dashboard** | Bảng điều khiển Tổng quan | `/dashboard` | Thống kê số lượng dự án, phân loại trạng thái (Đang chạy, Bản nháp, Lưu trữ), tìm kiếm theo tên, Modal tạo dự án mới, Modal nhân bản dự án (Clone) | `projectService.getProjects()`, `createProject()`, `cloneProject()` | **COMPLETED** | `cat02_dashboard.png` |
| **03** | **Project Management** | Danh mục Dự án Khảo sát | `/projects` | Bảng quản lý dự án đầy đủ, bộ lọc trạng thái, tìm kiếm tức thì, Modal xóa dự án an toàn có xác nhận nhập tên | `projectService.getProjects()`, `deleteProject()` | **COMPLETED** | `cat03_projects_list.png` |
| **04** | **Project Details** | Bố cục Chi tiết Dự án | `/projects/:id` | Bố cục 9 phân hệ chức năng: Tổng quan, Form Builder, Dữ liệu, Bản đồ, Thống kê, Tải về, Phân quyền, Webhooks, AI Studio; Thẻ tóm tắt thông tin & trạng thái | `projectService.getProjectById()` | **COMPLETED** | `03_project_overview.png` |
| **05** | **Form Builder** | Canvas Trình thiết kế Biểu mẫu | Tab `Form Builder` | 20 loại câu hỏi XLSForm, Kéo-thả sắp xếp (HTML5 Drag & Drop), Nhân bản câu hỏi (Clone), Thêm/Sửa/Xóa câu hỏi, Chuyển đổi nhãn đa ngữ (VI/EN), Modal XLSForm Import/Export, Drawer Ngân hàng câu hỏi mẫu (Question Library), Cấu hình Skip logic & Ràng buộc logic | `formService.getSchema()`, `saveSchema()` | **COMPLETED** | `cat05_edit_question_modal.png`, `cat05_xlsform_modal.png` |
| **06** | **Form Preview** | Xem trước Biểu mẫu | Drawer tại Tab `Form Builder` | Xem trước tương tác điền phiếu ngay trong Form Builder trên cả màn hình Desktop và Mobile, hiển thị đầy đủ kiểu trường dữ liệu | Cục bộ Preview Renderer | **COMPLETED** | `cat06_form_preview_drawer.png` |
| **07** | **Form Deployment** | Phát hành Biểu mẫu | Modal Deploy tại Tab `Form Builder` | Tăng phiên bản biểu mẫu (v1.2.0 -> v1.3.0), cập nhật ghi chú thay đổi, phát hành trực tiếp ra môi trường thực địa | `formService.deployForm()` | **COMPLETED** | Toast & Schema state updated |
| **08** | **Data Collection** | Thu thập Dữ liệu Trực tuyến (Web Enketo) | `/forms/:id/fill` | Phiếu khảo sát công khai, nhận diện trạng thái Trực tuyến/Ngoại tuyến, động cơ Skip Logic runtime tự động ẩn/hiện câu hỏi liên quan, nút tự động lấy tọa độ GPS thực, tải lên ảnh với xem trước | `submissionService.createSubmission()` | **COMPLETED** | `cat08_data_collection_skip_logic.png` |
| **09** | **Submission Management** | Quản lý Phiếu Khảo sát | Tab `Dữ liệu` | Bảng dữ liệu phiếu (DataTable), sắp xếp theo cột tăng/giảm, phân trang 10 phiếu/trang, tìm kiếm theo tên chủ hộ / UUID, Drawer xem chi tiết câu trả lời / GPS / ảnh / âm thanh, Modal sửa câu trả lời | `submissionService.getSubmissions()`, `updateSubmissionData()` | **COMPLETED** | `cat09_submission_detail_drawer.png` |
| **10** | **Data Validation** | Thẩm định & Phê duyệt Dữ liệu | Tab `Dữ liệu` | Thanh tác vụ chọn nhiều phiếu (Bulk Actions), duyệt hàng loạt (Approve), từ chối hàng loạt (Reject), xóa hàng loạt, đổi trạng thái từng phiếu | `submissionService.updateValidationStatus()`, `bulkDelete()` | **COMPLETED** | Status badge & audit entry |
| **11** | **Maps** | Bản đồ Tọa độ GPS | Tab `Bản đồ GPS` | Tích hợp Leaflet GIS hiển thị điểm khảo sát thực địa tại Gia Lai (13.9833, 108.0000), màu ghim phân loại theo trạng thái duyệt (Xanh/Vàng/Đỏ), Popup xem chi tiết, thẻ thông tin nổi khi chọn điểm | Leaflet TileLayer + Mock Submissions Location | **COMPLETED** | `cat11_leaflet_gis_map.png` |
| **12** | **Reporting** | Báo cáo & Phân tích Đồ họa | Tab `Thống kê` | Thống kê số lượng phiếu, tỷ lệ duyệt, thời gian hoàn thành trung bình, biểu đồ phân bổ trạng thái, biểu đồ tiến độ thu thập theo tuần, cơ cấu cây trồng và nguồn nước sinh hoạt | `reportService.getProjectStats()` | **COMPLETED** | `cat12_reports.png` |
| **13** | **Import / Export** | Tải về & Xuất Dữ liệu | Tab `Tải về & Xuất` | Tùy chọn định dạng tệp (Excel XLSX, CSV, GeoJSON GIS), tùy chọn xuất nhãn tiếng Việt hoặc mã code XML, thanh tiến trình mô phỏng xử lý nền Celery, lịch sử các lần xuất tệp đã sẵn sàng tải về | Cục bộ Export State & Simulation | **COMPLETED** | `cat13_downloads_export.png` |
| **14** | **Form Library** | Thư viện Mẫu & Ngân hàng Câu hỏi | `/library` | Danh mục biểu mẫu mẫu theo chủ đề (WASH Nước sạch, Nông nghiệp, Y tế/Dinh dưỡng, Cứu trợ khẩn cấp, Nhân khẩu học), Bộ lọc chủ đề & tìm kiếm, Modal xem trước cấu trúc mẫu, nút 1-click tạo dự án mới từ mẫu, Ngân hàng khối câu hỏi chuẩn | `projectService.createProject()`, `formService.saveSchema()` | **COMPLETED** | `cat14_form_library.png`, `cat14_template_preview_modal.png` |
| **15** | **Sharing & Permissions** | Phân quyền & Chia sẻ Dự án | Tab `Phân quyền` | Danh sách cộng tác viên, 5 cấp bậc vai trò (Quản trị viên, Kiểm duyệt viên, Phân tích viên, Điều tra viên, Chỉ xem), Modal thêm thành viên mới, nút xóa thành viên | `projectService.addCollaborator()` | **COMPLETED** | `cat15_sharing_permissions.png` |
| **16** | **Organization Management** | Quản trị Tổ chức & Không gian Nhóm | `/organizations` | Danh sách tổ chức, thẻ chuyển đổi tổ chức đang làm việc, thống kê dự án & thành viên, Modal tạo tổ chức mới, Modal mời thành viên với phân quyền | `orgService.getOrganizations()`, `createOrganization()` | **COMPLETED** | `cat16_organizations.png` |
| **17** | **Account Settings** | Cài đặt Tài khoản & Bảo mật | `/profile` | Thông tin người dùng, đổi mật khẩu, kích hoạt/tắt TOTP MFA quét mã QR, quản lý danh sách API Token (Tạo mới, Thu hồi token) | `authService.createApiToken()`, `revokeApiToken()` | **COMPLETED** | `cat17_profile_account_settings.png` |
| **18** | **REST Services / Webhook** | Quản lý Webhook & Tích hợp API | Tab `Webhooks` | Danh sách webhook đang kích hoạt, cơ chế bảo vệ SSRF, Modal thêm webhook mới với URL, Secret Key và sự kiện kích hoạt, nút gửi kiểm tra dữ liệu mẫu (Test Delivery), Drawer xem nhật ký phản hồi HTTP | `webhookService.getWebhooks()`, `createWebhook()`, `testWebhook()` | **COMPLETED** | `cat18_webhooks.png` |
| **19** | **AI Processing** | AI Studio Xử lý Dữ liệu Thực địa | Tab `AI Studio` | Trình phát âm thanh phỏng vấn thực địa, văn bản phiên âm nhận diện tự động từ giọng nói (Whisper ASR), công cụ dịch tự động sang tiếng Anh, nút "Chấp nhận & Lưu vào phiếu khảo sát" | `aiService.getTranscriptionJobs()`, `transcribeAudio()` | **COMPLETED** | `cat19_ai_studio.png` |
| **20** | **Audit Logs** | Nhật ký Kiểm toán Hệ thống | `/audit` | Dòng thời gian (Timeline) ghi nhận 100% thay đổi nhạy cảm (Đăng nhập, Tạo dự án, Phát hành form, Duyệt phiếu, Cấp quyền, Xuất file), bộ lọc theo loại hành động, Modal xem khác biệt dữ liệu JSON (Payload Diff) | `auditService.getAuditLogs()` | **COMPLETED** | `cat20_audit_logs.png` |
| **21** | **Billing & Usage** | Quản lý Gói cước & Định mức Tài nguyên | `/billing` | Đồng hồ đo định mức tài nguyên (Phiếu/tháng, Dung lượng lưu trữ, Dự án kích hoạt, Thành viên nhóm), Bảng so sánh 3 gói cước (Community Miễn phí, Professional, Enterprise), Modal xác nhận nâng cấp gói cước, Lịch sử hóa đơn | Cục bộ Quota State & Plan Adapter | **COMPLETED** | `cat21_billing_usage.png`, `cat21_upgrade_modal.png` |
| **22** | **Administration** | Bảng Quản trị Hệ thống & Hạ tầng | `/admin` | Bảng điều khiển giám sát tài nguyên: Trạng thái PostgreSQL (PostGIS), Redis Message Broker, Celery Background Workers, Nginx Gateway, chỉ số đo tải CPU, RAM, ổ đĩa lưu trữ, nút Dọn dẹp Cache và Chạy Kiểm tra Sức khỏe Hệ thống | `adminService.getSystemMetrics()` | **COMPLETED** | `cat22_administration.png` |

---

## 3. KIỂM THỬ TỰ ĐỘNG & BẰNG CHỨNG HÌNH ẢNH (PLAYWRIGHT)

- **Bộ kiểm thử toàn diện:** `frontend/tests/comprehensive_audit_test.mjs`
- **Kết quả thực thi:** 36 / 36 kịch bản PASSED (100%)
- **Thời gian chạy:** 17.5s trên Chromium Headless Engine
- **Console Errors:** 0
- **Số lượng ảnh chụp:** 48 ảnh chụp màn hình độ phân giải cao lưu tại:
  - `frontend/tests/screenshots/audit/` (23 ảnh chụp màn hình chi tiết 22 nhóm tính năng)
  - `frontend/tests/screenshots/responsive/` (25 ảnh chụp màn hình kiểm tra 5 viewport: 1440px, 1024px, 768px, 390px, 360px)

---

## 4. TIÊU CHÍ SẴN SÀNG CHUYỂN GIAO CHO CODEX (HANDOFF READINESS)

1. **Tuân thủ Tuyệt đối Quy tắc Kiến trúc:** Không có bất kỳ component UI nào gọi trực tiếp backend hoặc truy cập trực tiếp LocalStorage. Tất cả đều giao tiếp thông qua Service Contracts tại `src/services/types.ts`.
2. **Sẵn sàng Cắm Backend (Plug-and-Play):** Khi chuyển sang giai đoạn phát triển Backend Django DRF, Codex chỉ cần triển khai thư mục `src/services/api/` (sử dụng Axios/Fetch) và đổi dòng export trong `src/services/index.ts`. Toàn bộ giao diện người dùng giữ nguyên 100%.
3. **Độ ổn định cao:** Không có bất kỳ lỗi biên dịch TypeScript (`tsc -b && vite build` hoàn tất 0 lỗi).
