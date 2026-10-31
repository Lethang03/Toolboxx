# MUNASHI TOOLBOX — BACKEND HANDOFF READINESS SPECIFICATION

**Dành cho:** Codex Backend Engineering Team (Django, PostgreSQL PostGIS, Celery, Redis)  
**Ngày bàn giao:** 31/10/2026  
**Trạng thái Frontend:** **100% Hoàn thiện — Sẵn sàng gắn kết API thực tế**

---

## 1. NGUYÊN TẮC BÀN GIAO & TÁCH BIỆT TRÁCH NHIỆM

1. **Giữ nguyên 100% cấu trúc giao diện Frontend:**
   - Codex **KHÔNG** được thiết kế lại UI, đổi màu sắc, đổi font chữ hay đổi bố cục các component đã nghiệm thu.
   - Frontend đã được nghiệm thu bằng 328 bài kiểm thử Playwright tự động.
2. **Thay thế tầng Mock Service bằng HTTP Client thực tế:**
   - Trong `frontend/src/services/index.ts`, các export service hiện đang trỏ về `mockAuthService`, `mockProjectService`, v.v.
   - Codex chỉ cần tạo các triển khai thực tế bằng Axios (`apiAuthService`, `apiProjectService`, v.v.) tuân thủ đúng các Interface trong `frontend/src/services/types.ts`.
   - Chuyển cờ trong `index.ts` để kết nối Backend thực sự.

---

## 2. KIẾN TRÚC BACKEND ĐƯỢC ĐỀ XUẤT CHO CODEX

```
+-----------------------------------------------------------------------------------+
|                                 BACKEND ARCHITECTURE                              |
+-----------------------------------------------------------------------------------+
| 1. Framework:          Python 3.11+ / Django 5.x + Django REST Framework (DRF)    |
| 2. Cơ sở dữ liệu:     PostgreSQL 16 + Tiện ích không gian PostGIS (WGS84 / EPSG)  |
| 3. Message Broker:     Redis 7.x (Cache, Session & Celery Task Queue)              |
| 4. Background Workers: Celery 5.x (Xuất file Excel/KML, AI Transcription, Webhook)|
| 5. File Storage:       MinIO / AWS S3 (Lưu trữ ảnh khảo sát, âm thanh, video)     |
| 6. Xác thực & Phân quyền: SimpleJWT (Access/Refresh Tokens), PyOTP (TOTP 2FA)     |
| 7. Kobo Engine Core:   PyXForm (Chuyển đổi XLSForm), Enketo Express Integration   |
+-----------------------------------------------------------------------------------+
```

---

## 3. DANH SÁCH ENDPOINTS REST API CẦN TRIỂN KHAI

### 3.1. Xác thực & Quản lý Tài khoản (Authentication)
- `POST /api/v1/auth/login/` &mdash; Đăng nhập bằng email/mật khẩu, trả về cặp JWT tokens hoặc yêu cầu mã OTP 2FA nếu tài khoản đã kích hoạt MFA.
- `POST /api/v1/auth/mfa/verify/` &mdash; Xác thực mã 6 chữ số TOTP.
- `POST /api/v1/auth/register/` &mdash; Đăng ký tài khoản mới.
- `GET /api/v1/auth/me/` &mdash; Lấy thông tin người dùng đang đăng nhập.
- `PUT /api/v1/auth/profile/` &mdash; Cập nhật thông tin hồ sơ cá nhân.
- `POST /api/v1/auth/change-password/` &mdash; Đổi mật khẩu.
- `GET /api/v1/auth/tokens/` & `POST /api/v1/auth/tokens/` &mdash; Quản trị API Tokens phục vụ KoboCollect.

### 3.2. Quản lý Tổ chức & Phân quyền (Organizations & Teams)
- `GET /api/v1/organizations/` & `POST /api/v1/organizations/`
- `GET /api/v1/organizations/:id/members/` & `POST /api/v1/organizations/:id/invite/`
- `DELETE /api/v1/organizations/:id/members/:memberId/`

### 3.3. Quản lý Dự án & Biểu mẫu (Projects & Forms)
- `GET /api/v1/projects/` & `POST /api/v1/projects/`
- `GET /api/v1/projects/:id/` & `PUT /api/v1/projects/:id/` & `DELETE /api/v1/projects/:id/`
- `GET /api/v1/projects/:id/form/` & `PUT /api/v1/projects/:id/form/` &mdash; Lưu JSON Schema biểu mẫu.
- `POST /api/v1/projects/:id/deploy/` &mdash; Phát hành phiên bản biểu mẫu mới (tự động tăng version).
- `POST /api/v1/projects/:id/transfer-ownership/` &mdash; Chuyển giao quyền sở hữu.
- `GET /api/v1/projects/:id/collaborators/` & `POST /api/v1/projects/:id/collaborators/`

### 3.4. Thu thập & Thẩm định Dữ liệu (Submissions)
- `POST /api/v1/forms/:id/submissions/` &mdash; Nộp phiếu khảo sát mới từ trình duyệt hoặc KoboCollect (hỗ trợ multipart form data kèm tệp đính kèm).
- `GET /api/v1/projects/:id/submissions/` &mdash; Lấy danh sách phiếu có phân trang, lọc theo GPS, trạng thái.
- `PATCH /api/v1/submissions/:id/validate/` &mdash; Chuyển đổi trạng thái `approved`, `rejected`, `submitted`.
- `POST /api/v1/submissions/:id/duplicate/` &mdash; Nhân bản phiếu khảo sát.

### 3.5. Xuất dữ liệu & Hàng đợi Celery (Exports & Background Tasks)
- `POST /api/v1/projects/:id/exports/` &mdash; Đưa tác vụ xuất dữ liệu vào hàng đợi Celery, trả về `task_id`.
- `GET /api/v1/tasks/:taskId/status/` &mdash; Truy vấn tiến độ Celery Worker (0% -> 100%).
- `GET /api/v1/exports/:id/download/` &mdash; Tải tệp kết quả (XLSX, CSV, GeoJSON, KML, ZIP).

### 3.6. Tích hợp Webhooks & Bảo vệ SSRF
- `GET /api/v1/projects/:id/webhooks/` & `POST /api/v1/projects/:id/webhooks/`
- `POST /api/v1/webhooks/:id/test/` &mdash; Bắn thử gói tin HTTP POST kèm chữ ký HMAC-SHA256 (`X-Munashi-Signature`).
- **Lưu ý bảo mật SSRF:** Backend phải cài đặt thư viện kiểm tra DNS resolution, chặn đứng dải IP `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` và link-local `169.254.0.0/16`.

### 3.7. AI Processing Studio & Whisper STT
- `POST /api/v1/ai/transcribe/` &mdash; Nạp file audio vào Celery Worker gọi OpenAI Whisper hoặc local Whisper model để chuyển thành text.
- `POST /api/v1/ai/translate/` &mdash; Dịch thuật sang tiếng Anh.

---

## 4. KẾ HOẠCH BÀN GIAO CHO CODEX
Frontend đã hoàn thiện 100% tài liệu và bộ test Playwright. Codex có thể chạy lệnh `npm test` hoặc `node frontend/tests/...` bất kỳ lúc nào để thẩm tra sự ổn định của frontend trước khi triển khai các API endpoints.

