# MUNASHI TOOLBOX — FRONTEND & BACKEND INTEGRATION GUIDE
# ADAPTER PATTERN, API CLIENT & CONTEXT BINDING

## I. TỔNG QUAN KIẾN TRÚC TÍCH HỢP
Hệ thống Frontend Munashi Toolbox tại `F:\Toolbox\frontend` đã được kết nối với Django REST Framework Backend tại `F:\Toolbox\backend` thông qua mô hình **Adapter Pattern**.

### Cấu trúc mã nguồn tích hợp:
- `frontend/src/services/api/client.ts`: HTTP Client chuẩn hóa sử dụng native `fetch`, tự động đính kèm `Authorization: Bearer <token>` và `X-Organization-Id`, quản lý `ApiError` và mã phản hồi HTTP.
- `frontend/src/services/api/authService.ts`: Triển khai `IAuthService` gọi trực tiếp các endpoints `/api/v1/auth/`.
- `frontend/src/services/api/orgService.ts`: Triển khai `IOrgService` gọi trực tiếp các endpoints `/api/v1/organizations/`.
- `frontend/src/services/api/auditService.ts`: Triển khai `IAuditService` gọi trực tiếp `/api/v1/audit-logs/`.
- `frontend/src/services/index.ts`: Tầng chuyển mạch dịch vụ (Service Switcher Layer). Khi `VITE_USE_MOCK !== 'true'`, hệ thống chuyển tiếp toàn bộ yêu cầu sang `realAuthService`, `realOrgService`, và `realAuditService`.

---

## II. QUY TRÌNH XÁC THỰC VÀ BẢO TOÀN TRẠNG THÁI (AUTHENTICATION FLOW)

1. **Đăng nhập (`/login`):**
   - Người dùng gửi email và password.
   - `authService.login(email, pass)` gửi `POST /api/v1/auth/login/`.
   - Nếu tài khoản yêu cầu TOTP: Backend trả về `mfa_required: true`. Frontend hiển thị modal nhập mã OTP 6 chữ số.
   - Khi hoàn tất, Backend cấp `token` (JWT Access Token) và `refresh` (JWT Refresh Token).
   - Token được lưu vào `localStorage.setItem('munashi_token', token)`.
2. **Khôi phục phiên làm việc:**
   - Tại `frontend/src/context/AuthContext.tsx`, hàm `useEffect` gọi `authService.getCurrentUser()`.
   - `apiClient` kiểm tra token; nếu có, gửi `GET /api/v1/auth/me/` để tải hồ sơ người dùng thực tế từ PostgreSQL / SQLite.
3. **Quản lý Tổ chức (`/organizations`):**
   - `OrgContext` gọi `orgService.getOrganizations()`.
   - Backend lọc và chỉ trả về các tổ chức mà người dùng là Chủ sở hữu (`owner`) hoặc Thành viên (`member`).
   - Mọi thao tác thêm tổ chức mới được lưu trực tiếp vào cơ sở dữ liệu và hiển thị ngay trên UI.

