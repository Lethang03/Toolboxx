# API IMPLEMENTATION MATRIX — MUNASHI TOOLBOX

**Tiêu chuẩn:** RESTful JSON API v2 / OpenAPI 3.0 / OpenRosa v1.0  
**Xác thực:** Bearer JWT / API Token / OpenRosa Basic/Digest Auth  
**Trạng thái triển khai:** BASELINED  

---

## 1. DANH SÁCH CHI TIẾT ENDPOINTS THEO 15 MODULE

| Module ID | Tên Module | Endpoint | HTTP Method | Quyền hạn (Permissions) | Mô tả & Schema | Trạng thái |
|---|---|---|---|---|---|---|
| **M01** | Authentication | `/api/v1/auth/register/` | POST | Public | Đăng ký tài khoản người dùng mới | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/login/` | POST | Public | Đăng nhập trả về JWT Access/Refresh tokens | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/refresh/` | POST | Public | Cấp mới Access Token bằng Refresh Token | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/logout/` | POST | Authenticated | Thu hồi token & kết thúc phiên làm việc | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/password-reset/` | POST | Public | Gửi email yêu cầu đặt lại mật khẩu | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/password-reset-confirm/` | POST | Public | Xác nhận đổi mật khẩu với token an toàn | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/mfa/setup/` | POST | Authenticated | Khởi tạo TOTP Secret và sinh mã QR | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/mfa/verify/` | POST | Authenticated | Xác thực mã 6 số TOTP và kích hoạt MFA | IN PROGRESS |
| **M01** | Authentication | `/api/v1/auth/api-tokens/` | GET, POST | Authenticated | Quản lý API Key cho người dùng / hệ thống ngoài | IN PROGRESS |
| **M02** | User & Org | `/api/v1/users/me/` | GET, PUT, PATCH | Authenticated | Xem và cập nhật hồ sơ cá nhân | IN PROGRESS |
| **M02** | User & Org | `/api/v1/organizations/` | GET, POST | Authenticated | Danh sách & tạo mới tổ chức | IN PROGRESS |
| **M02** | User & Org | `/api/v1/organizations/{id}/` | GET, PUT, DELETE | Org Admin | Chi tiết, cập nhật hoặc xóa tổ chức | IN PROGRESS |
| **M02** | User & Org | `/api/v1/organizations/{id}/members/` | GET, POST | Org Admin | Danh sách và gửi lời mời thành viên tổ chức | IN PROGRESS |
| **M02** | User & Org | `/api/v1/organizations/{id}/members/{uid}/`| PATCH, DELETE | Org Admin | Cập nhật vai trò (Role) hoặc xóa thành viên | IN PROGRESS |
| **M03** | Projects | `/api/v1/projects/` | GET, POST | Authenticated | Lọc, tìm kiếm, phân trang và tạo dự án mới | IN PROGRESS |
| **M03** | Projects | `/api/v1/projects/{id}/` | GET, PUT, PATCH, DELETE | Project Perm | Xem chi tiết, cập nhật hoặc archive/xóa dự án | IN PROGRESS |
| **M03** | Projects | `/api/v1/projects/{id}/clone/` | POST | Project Perm | Sao chép toàn bộ dự án và cấu trúc biểu mẫu | IN PROGRESS |
| **M03** | Projects | `/api/v1/projects/{id}/transfer/`| POST | Project Owner | Chuyển giao quyền sở hữu dự án | IN PROGRESS |
| **M04** | Form Builder | `/api/v1/projects/{id}/forms/` | GET, POST | Project Perm | Lấy schema biểu mẫu hoặc tạo mới | IN PROGRESS |
| **M04** | Form Builder | `/api/v1/forms/{id}/` | GET, PUT, PATCH | Form Designer | Cập nhật câu hỏi, nhóm, choices, skip logic | IN PROGRESS |
| **M04** | Form Builder | `/api/v1/forms/{id}/validate/`| POST | Form Designer | Kiểm tra tính hợp lệ của biểu mẫu qua pyxform | IN PROGRESS |
| **M04** | Form Builder | `/api/v1/forms/{id}/deploy/` | POST | Form Designer | Biên dịch XForm XML và phát hành phiên bản mới | IN PROGRESS |
| **M04** | Form Builder | `/api/v1/forms/{id}/import-xlsform/`| POST | Form Designer | Nhập biểu mẫu từ tệp XLSX / XLSForm chuẩn | IN PROGRESS |
| **M04** | Form Builder | `/api/v1/forms/{id}/export-xlsform/`| GET | Form Designer | Xuất biểu mẫu hiện tại ra tệp XLSX chuẩn | IN PROGRESS |
| **M04** | Form Builder | `/api/v1/forms/{id}/preview/` | GET | Form Designer | Trả về cấu trúc chạy thử nghiệm (Form Preview) | IN PROGRESS |
| **M05** | Data Collection | `/api/v1/forms/{id}/submissions/` | POST | Public / Token | Tiếp nhận submission từ Web Form | IN PROGRESS |
| **M06** | OpenRosa/Offline| `/openrosa/formList/` | GET | Basic / Token | Danh sách XForms XML cho KoboCollect / ODK | IN PROGRESS |
| **M06** | OpenRosa/Offline| `/openrosa/forms/{id}/form.xml`| GET | Basic / Token | Tải nội dung XForm XML về thiết bị di động | IN PROGRESS |
| **M06** | OpenRosa/Offline| `/openrosa/submission/` | POST | Basic / Token | Nhận submission multipart từ KoboCollect | IN PROGRESS |
| **M07** | Submissions | `/api/v1/projects/{id}/submissions/`| GET | Analyst / Mgr | Danh sách, tìm kiếm, lọc câu trả lời, phân trang | IN PROGRESS |
| **M07** | Submissions | `/api/v1/submissions/{id}/` | GET, PUT, DELETE| Analyst / Mgr | Chi tiết, chỉnh sửa hoặc xóa phiếu khảo sát | IN PROGRESS |
| **M07** | Submissions | `/api/v1/submissions/{id}/validation/`| POST | Validator / Mgr| Phê duyệt/từ chối phiếu (approved, rejected) | IN PROGRESS |
| **M07** | Submissions | `/api/v1/submissions/bulk-update/`| POST | Manager | Cập nhật hàng loạt trạng thái các phiếu | IN PROGRESS |
| **M07** | Submissions | `/api/v1/submissions/bulk-delete/`| POST | Manager | Xóa hàng loạt bản ghi theo điều kiện | IN PROGRESS |
| **M08** | Permissions | `/api/v1/projects/{id}/collaborators/`| GET, POST | Project Owner | Xem và cấp quyền cộng tác viên theo hàng/cột | IN PROGRESS |
| **M08** | Permissions | `/api/v1/projects/{id}/collaborators/{uid}/`| PATCH, DELETE| Project Owner | Sửa hoặc thu hồi quyền truy cập | IN PROGRESS |
| **M09** | Reports & Maps | `/api/v1/projects/{id}/reports/summary/`| GET | Analyst / Mgr | Thống kê số lượng, tỷ lệ, tần suất câu trả lời | IN PROGRESS |
| **M09** | Reports & Maps | `/api/v1/projects/{id}/reports/timeseries/`| GET| Analyst / Mgr | Thống kê tiến độ thu thập theo thời gian | IN PROGRESS |
| **M09** | Reports & Maps | `/api/v1/projects/{id}/reports/map-data/` | GET | Analyst / Mgr | Xuất GeoJSON tọa độ GPS các cuộc khảo sát | IN PROGRESS |
| **M10** | Import / Export | `/api/v1/projects/{id}/exports/`| GET, POST | Analyst / Mgr | Khởi tạo job xuất XLSX/CSV/GeoJSON qua Celery | IN PROGRESS |
| **M10** | Import / Export | `/api/v1/exports/{id}/status/` | GET | Analyst / Mgr | Kiểm tra tiến độ job xuất file | IN PROGRESS |
| **M10** | Import / Export | `/api/v1/exports/{id}/download/`| GET | Analyst / Mgr | Tải về file kết quả khảo sát đã xử lý | IN PROGRESS |
| **M11** | Webhooks | `/api/v1/projects/{id}/webhooks/`| GET, POST | Project Admin | Quản lý cấu hình Webhook đẩy dữ liệu ra ngoài | IN PROGRESS |
| **M11** | Webhooks | `/api/v1/webhooks/{id}/test/` | POST | Project Admin | Gửi gói tin giả lập kiểm thử endpoint đích | IN PROGRESS |
| **M11** | Webhooks | `/api/v1/webhooks/{id}/deliveries/`| GET | Project Admin | Xem lịch sử gửi, mã HTTP phản hồi và log lỗi | IN PROGRESS |
| **M12** | AI Processing | `/api/v1/ai/transcribe-audio/` | POST | Analyst / Mgr | Khởi tạo job chuyển đổi ghi âm phỏng vấn ra chữ | IN PROGRESS |
| **M12** | AI Processing | `/api/v1/ai/translate-text/` | POST | Analyst / Mgr | Dịch văn bản câu trả lời sang ngôn ngữ khác | IN PROGRESS |
| **M12** | AI Processing | `/api/v1/ai/jobs/{id}/status/` | GET | Analyst / Mgr | Kiểm tra trạng thái xử lý AI | IN PROGRESS |
| **M12** | AI Processing | `/api/v1/ai/jobs/{id}/review/` | POST | Analyst / Mgr | Xem lại và chấp nhận kết quả AI vào phiếu | IN PROGRESS |
| **M13** | Audit Logs | `/api/v1/audit/logs/` | GET | Auditor / Admin| Truy vấn nhật ký thay đổi và vết chỉnh sửa | IN PROGRESS |
| **M14** | File Storage | `/api/v1/files/upload/` | POST | Authenticated | Tải lên ảnh, file đính kèm với MIME validation | IN PROGRESS |
| **M14** | File Storage | `/api/v1/files/{id}/` | GET | Permitted User | Tải về tệp có ký số (Signed Download URL) | IN PROGRESS |
| **M15** | System Admin | `/api/v1/admin/health/` | GET | SuperAdmin | Kiểm tra sức khỏe hệ thống, DB, Redis, Celery | IN PROGRESS |
| **M15** | System Admin | `/api/v1/admin/metrics/` | GET | SuperAdmin | Thống kê dung lượng lưu trữ, số submission | IN PROGRESS |

