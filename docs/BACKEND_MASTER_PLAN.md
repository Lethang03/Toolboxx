# MUNASHI TOOLBOX — MASTER BACKEND DEVELOPMENT PLAN
# PRODUCTION BACKEND & FULL FUNCTIONAL INTEGRATION

## 1. TỔNG QUAN KIẾN TRÚC
Munashi Toolbox là hệ thống quản lý khảo sát và thu thập dữ liệu hiện trường toàn diện, tương thích các chuẩn kỹ thuật cốt lõi của **KoboToolbox** (KPI, Formpack, Enketo Core, Collect, OpenRosa API).

- **Backend Framework:** Python 3.14 + Django 6.1 + Django REST Framework + SimpleJWT.
- **Database Engine:** PostgreSQL 16 (PostGIS) / SQLite 3 (bền vững với WAL mode, foreign keys, JSONField).
- **API Architecture:** RESTful JSON API v1 tuân thủ chuẩn OpenAPI 3.0 (drf-spectacular), Swagger UI tại `/api/docs/`.
- **Security:** Mã hóa mật khẩu PBKDF2/SHA256, Xác thực đa yếu tố TOTP (RFC 6238 via `pyotp`), API Tokens quản lý qua SHA-256 hash, RBAC 4 cấp (`owner`, `admin`, `member`, `viewer`), Rate limiting, Audit Event Logging toàn diện.
- **Frontend Integration:** Kiến trúc Adapter Pattern tại `frontend/src/services/` kết nối trực tiếp với backend endpoints `http://127.0.0.1:8000/api/v1`.

---

## 2. LỘ TRÌNH 6 ĐỢT TRIỂN KHAI TĂNG TỐC

| Đợt | Các Module Trọng Tâm | Trạng Thái | Số Test PASS |
| :--- | :--- | :---: | :---: |
| **Đợt 01** | **Module 01: Infrastructure & Database**<br>**Module 02: Authentication & Security**<br>**Module 03: Organization & RBAC** | **COMPLETED** | **54 / 54 (100%)** |
| **Đợt 02** | **Module 04: Project Management**<br>**Module 05: Form Asset & Versioning**<br>**Module 06: Form Engine Integration** | **IN PROGRESS** | Kế hoạch tiếp theo |
| **Đợt 03** | **Module 07: Form Deployment**<br>**Module 08: Submission Management**<br>**Module 09: Files & Media Storage** | PENDING | - |
| **Đợt 04** | **Module 10: OpenRosa / KoboCollect Protocol**<br>**Module 11: Offline Data Collection UX**<br>**Module 12: Dynamic Data Attachments** | PENDING | - |
| **Đợt 05** | **Module 13: Reporting Engine & Analytics**<br>**Module 14: GIS Geospatial Data & Maps**<br>**Module 15: Data Import / Export (XLSX, CSV, GeoJSON)** | PENDING | - |
| **Đợt 06** | **Module 16: Webhooks & SSRFGuard**<br>**Module 17: AI Processing Studio**<br>**Module 18: Audit Logs & System Administration** | PENDING | - |

---

## 3. NGUYÊN TẮC NGHIỆM THU TỪNG ĐỢT
1. Không sử dụng mock data để thay thế nghiệp vụ backend trong các module đã được tích hợp thật.
2. Kiểm tra chuỗi khép kín: Frontend $\rightarrow$ API $\rightarrow$ Backend $\rightarrow$ Database $\rightarrow$ API Response $\rightarrow$ Frontend.
3. Dữ liệu được lưu trữ thật vào database và bảo đảm toàn vẹn qua các lần khởi động lại server.
4. Chạy kiểm thử tự động trên trình duyệt Chromium (Playwright) và unit/integration tests trước khi commit Git.

