# UI — API INTEGRATION MATRIX — MUNASHI TOOLBOX

**Mục tiêu:** Kết nối toàn bộ giao diện Antigravity với hệ thống API thực tế, loại bỏ hoàn toàn mock adapter.  
**Trạng thái tích hợp:** BASELINED  

---

## 1. MA TRẬN ÁNH XẠ THAO TÁC GIAO DIỆN VÀO API THỰC TẾ

| Màn hình / Component Frontend | Thao tác người dùng (User Action) | Endpoint API tương ứng | Phương thức | Xử lý Loading & Error Handling |
|---|---|---|---|---|
| **Auth / Login** | Nhập email, mật khẩu -> Bấm "Đăng nhập" | `/api/v1/auth/login/` | POST | Spinner nút bấm, lưu JWT vào HTTP-only cookie hoặc Secure Storage, chuyển hướng Dashboard |
| **Auth / Register** | Điền thông tin -> Bấm "Tạo tài khoản" | `/api/v1/auth/register/` | POST | Validate form client-side, hiển thị toast thành công / lỗi trùng email từ Backend |
| **Auth / MFA** | Nhập OTP 6 số -> Bấm "Xác thực" | `/api/v1/auth/mfa/verify/` | POST | Disable input khi đang verify, báo lỗi nếu sai mã OTP |
| **Organization / List** | Mở trang tổ chức | `/api/v1/organizations/` | GET | Skeleton loading, hiển thị danh sách tổ chức người dùng tham gia |
| **Organization / Create** | Nhập tên tổ chức -> Bấm "Lưu" | `/api/v1/organizations/` | POST | Modal đóng tự động, danh sách cập nhật ngay lập tức |
| **Projects / Dashboard** | Xem danh sách dự án, lọc, tìm kiếm | `/api/v1/projects/` | GET | Debounce tìm kiếm 300ms, phân trang server-side |
| **Projects / New Project** | Điền tên, mô tả -> Bấm "Khởi tạo" | `/api/v1/projects/` | POST | Chuyển hướng ngay sang Form Builder của dự án vừa tạo |
| **Projects / Clone** | Bấm menu "Nhân bản dự án" | `/api/v1/projects/{id}/clone/` | POST | Hiển thị modal tiến trình sao chép, tự động refresh list |
| **Form Builder / Editor** | Kéo thả câu hỏi, chỉnh sửa nhãn, kiểu dữ liệu | `/api/v1/forms/{id}/` | PATCH | Tự động lưu bản nháp (Auto-save) sau 1000ms idle |
| **Form Builder / Validate**| Bấm "Kiểm tra biểu mẫu" | `/api/v1/forms/{id}/validate/`| POST | Gọi pyxform validator, highlight trực tiếp các câu hỏi có lỗi cú pháp |
| **Form Builder / Deploy** | Bấm "Phát hành biểu mẫu (Deploy)" | `/api/v1/forms/{id}/deploy/` | POST | Khóa chỉnh sửa trong giây lát, cập nhật tag phiên bản mới |
| **Form Builder / XLSForm** | Upload file Excel `.xlsx` | `/api/v1/forms/{id}/import-xlsform/`| POST | Thanh tiến trình upload, hiển thị thông báo chi tiết số câu hỏi đã import |
| **Data Collection / Web** | Điền biểu mẫu khảo sát trên trình duyệt | `/api/v1/forms/{id}/submissions/` | POST | Hỗ trợ lưu tạm vào IndexedDB khi mất mạng, tự động gửi lại khi có mạng |
| **Submissions / Table** | Xem bảng dữ liệu khảo sát, tìm kiếm, lọc | `/api/v1/projects/{id}/submissions/`| GET | Tải dữ liệu theo trang (Lazy loading), lọc linh hoạt theo câu hỏi |
| **Submissions / Detail** | Bấm xem chi tiết 1 phiếu | `/api/v1/submissions/{id}/` | GET | Hiển thị toàn bộ câu trả lời, hình ảnh, file ghi âm đính kèm |
| **Submissions / Validate**| Đổi trạng thái sang "Phê duyệt / Từ chối"| `/api/v1/submissions/{id}/validation/`| POST | Cập nhật badge trạng thái tức thì, ghi vết lịch sử thẩm định |
| **Submissions / Bulk Delete**| Chọn nhiều dòng -> Bấm "Xóa đã chọn"| `/api/v1/submissions/bulk-delete/` | POST | Hộp thoại xác nhận nguy hiểm, reload lại trang sau khi xóa |
| **Permissions / Share** | Cấp quyền cho email khác (Viewer, Collector)| `/api/v1/projects/{id}/collaborators/`| POST | Cập nhật bảng cộng tác viên, chặn truy cập nếu không có quyền |
| **Reports / Summary** | Mở tab Thống kê | `/api/v1/projects/{id}/reports/summary/`| GET | Hiển thị biểu đồ tròn, cột dựa trên dữ liệu tổng hợp từ PostgreSQL |
| **Reports / Maps** | Mở tab Bản đồ vị trí | `/api/v1/projects/{id}/reports/map-data/` | GET | Render các marker trên Leaflet/Mapbox từ GeoJSON thật |
| **Exports / Download** | Chọn định dạng (XLSX, CSV) -> Bấm "Xuất"| `/api/v1/projects/{id}/exports/` | POST | Polling status qua Celery, tự động kích hoạt tải file khi hoàn thành |
| **Webhooks / Config** | Nhập URL webhook -> Bấm "Thêm" | `/api/v1/projects/{id}/webhooks/` | POST | Validate URL (chặn SSRF), cấp mã secret token |
| **AI Studio / Transcribe**| Bấm "Chuyển âm thanh thành văn bản"| `/api/v1/ai/transcribe-audio/` | POST | Hiển thị spinner AI đang xử lý, cập nhật văn bản vào câu hỏi |
| **Audit Logs / Viewer** | Mở trang Lịch sử thao tác | `/api/v1/audit/logs/` | GET | Bảng timeline chi tiết: ai đã sửa, thời gian, IP và dữ liệu diff |

---

## 2. NGUYÊN TẮC KẾT NỐI (INTEGRATION RULES)
1. **Interceptor Authentication:** Axios client tự động gắn Header `Authorization: Bearer <token>` vào mọi request. Khi gặp mã lỗi `401 Unauthorized`, tự động gọi `/api/v1/auth/refresh/` để cấp lại token mà không gián đoạn trải nghiệm người dùng.
2. **Offline-First Resilience:** Giao diện thu thập dữ liệu web sử dụng Service Worker và IndexedDB để lưu trữ bản ghi khảo sát khi thiết bị mất kết nối Internet, hỗ trợ bấm "Đồng bộ ngay" khi có kết nối trở lại.
3. **No Mock Fallback:** Khi module backend đã hoàn thiện, toàn bộ mock data generator trong frontend bị gỡ bỏ, đảm bảo mọi dữ liệu hiển thị đều đến từ database PostgreSQL.

