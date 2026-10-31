# ROUTE REGISTRY & NAVIGATION SPECIFICATION — MUNASHI TOOLBOX

**Mục tiêu:** Định nghĩa chuẩn toàn bộ đường dẫn URL của Frontend và ánh xạ tương ứng vào Backend API.  
**Nguyên tắc:** Giữ nguyên cấu trúc routes đã được chuẩn hóa bởi Antigravity.  

---

## 1. BẢNG ĐĂNG KÝ ĐƯỜNG DẪN GIAO DIỆN (FRONTEND ROUTE REGISTRY)

| STT | Route URL (Frontend) | Quyền truy cập (Auth Guard) | Component / Trang đảm nhiệm | Mô tả chức năng & Giao diện |
|---|---|---|---|---|
| **01** | `/login` | Public (Chưa đăng nhập) | `LoginPage` | Màn hình đăng nhập tài khoản & mã OTP MFA |
| **02** | `/register` | Public (Chưa đăng nhập) | `RegisterPage` | Màn hình đăng ký tài khoản người dùng mới |
| **03** | `/forgot-password` | Public | `ForgotPasswordPage` | Gửi link yêu cầu đặt lại mật khẩu |
| **04** | `/reset-password` | Public | `ResetPasswordPage` | Xác nhận mật khẩu mới qua token an toàn |
| **05** | `/` hoặc `/dashboard` | Protected (Cần đăng nhập) | `DashboardPage` | Danh sách dự án, bộ lọc, thẻ tóm tắt số liệu |
| **06** | `/organizations` | Protected | `OrganizationsPage` | Quản lý tổ chức, thành viên và vai trò |
| **07** | `/projects/new` | Protected | `CreateProjectModal` | Khởi tạo dự án mới (tên, lĩnh vực, quốc gia) |
| **08** | `/projects/:id` | Protected | `ProjectOverviewPage` | Tổng quan dự án, số lượng submission, link chia sẻ |
| **09** | `/projects/:id/builder` | Protected (Form Designer) | `FormBuilderPage` | Trình tạo biểu mẫu trực quan, thêm câu hỏi, logic |
| **10** | `/projects/:id/preview` | Protected | `FormPreviewModal` | Chạy thử nghiệm biểu mẫu trước khi phát hành |
| **11** | `/projects/:id/data` | Protected (Data Analyst) | `SubmissionsTablePage` | Xem bảng câu trả lời, tìm kiếm, lọc, duyệt phiếu |
| **12** | `/projects/:id/data/:subId` | Protected | `SubmissionDetailModal` | Xem chi tiết 1 phiếu, hình ảnh, file ghi âm |
| **13** | `/projects/:id/map` | Protected | `MapViewPage` | Bản đồ PostGIS hiển thị vị trí GPS các phiếu |
| **14** | `/projects/:id/reports` | Protected | `ReportsPage` | Biểu đồ cột, tròn thống kê tần suất câu trả lời |
| **15** | `/projects/:id/downloads`| Protected | `DownloadsPage` | Xuất dữ liệu ra file XLSX, CSV, GeoJSON |
| **16** | `/projects/:id/settings` | Protected (Project Owner) | `ProjectSettingsPage` | Phân quyền cộng tác viên, cấu hình Webhook |
| **17** | `/projects/:id/ai-studio`| Protected | `AIStudioPage` | Chuyển đổi ghi âm phỏng vấn ra chữ, dịch thuật |
| **18** | `/forms/:id/fill` | Public / Token Link | `PublicFormFillPage` | Link điền phiếu khảo sát web (cho điều tra viên) |
| **19** | `/audit` | Protected (Admin/Auditor) | `AuditLogsPage` | Nhật ký truy vết toàn bộ thao tác hệ thống |
| **20** | `/profile` | Protected | `UserProfilePage` | Cài đặt cá nhân, kích hoạt MFA, tạo API Key |
| **21** | `/admin` | Protected (SuperAdmin) | `SystemAdminPage` | Trạng thái máy chủ, Redis, Celery, lưu trữ |

---

## 2. QUY TẮC BẢO VỆ TUYẾN ĐƯỜNG (NAVIGATION GUARDS)
1. **Unauthenticated Guard:** Nếu người dùng chưa đăng nhập cố gắng truy cập bất kỳ route nào thuộc danh mục `Protected`, hệ thống tự động lưu URL đích vào `redirect_to` và chuyển hướng về `/login`.
2. **Permission Guard:** Nếu người dùng cố gắng vào `/projects/:id/settings` hoặc `/projects/:id/builder` mà không có quyền quản lý dự án, giao diện hiển thị thông báo lỗi `403 Forbidden - Bạn không có quyền truy cập khu vực này`.
3. **Draft Preservation:** Khi người dùng đang thao tác trên `/projects/:id/builder` và có thay đổi chưa lưu, nếu cố gắng chuyển sang route khác, trình duyệt sẽ hiển thị cảnh báo `Bạn có chắc muốn rời đi? Dữ liệu chưa lưu sẽ bị mất`.

