# MUNASHI TOOLBOX — DEPLOYMENT & OPERATION GUIDE
# HƯỚNG DẪN KHỞI CHẠY & VẬN HÀNH HỆ THỐNG MUNASHI TOOLBOX

## I. YÊU CẦU MÔI TRƯỜNG
- **Hệ điều hành:** Windows 10/11, macOS, hoặc Linux.
- **Python:** Phiên bản 3.12+ (Đã kiểm thử và chạy ổn định trên Python 3.14.7).
- **Node.js:** Phiên bản 20.x hoặc 24.x.
- **Cơ sở dữ liệu:** PostgreSQL 16 hoặc SQLite 3 (mặc định kèm theo dự án).

---

## II. CÁC BƯỚC KHỞI CHẠY BACKEND (DJANGO REST API)

1. **Di chuyển vào thư mục backend:**
   ```powershell
   cd F:\Toolbox\backend
   ```

2. **Cài đặt các gói phụ thuộc Python:**
   ```powershell
   python -m pip install -r requirements.txt
   ```

3. **Chạy di trú cơ sở dữ liệu (Database Migrations):**
   ```powershell
   python manage.py migrate
   ```

4. **Khởi tạo dữ liệu mẫu (Seeding initial users & organizations):**
   ```powershell
   $env:PYTHONIOENCODING="utf-8"
   python manage.py seed_data
   ```
   *Tài khoản mặc định được khởi tạo:*
   - Admin: `admin@munashi.org` / `Admin@123456`
   - Điều tra viên: `investigator@munashi.org` / `Investigator@123456`

5. **Khởi động Backend Server:**
   ```powershell
   python manage.py runserver 127.0.0.1:8000
   ```
   - Health Check: `http://127.0.0.1:8000/api/v1/health/`
   - Swagger UI: `http://127.0.0.1:8000/api/docs/`
   - OpenAPI Schema: `http://127.0.0.1:8000/api/schema/`

---

## III. CÁC BƯỚC KHỞI CHẠY FRONTEND (REACT + VITE)

1. **Di chuyển vào thư mục frontend:**
   ```powershell
   cd F:\Toolbox\frontend
   ```

2. **Cài đặt thư viện npm (nếu chưa có):**
   ```powershell
   npm install
   ```

3. **Khởi động Vite Dev Server:**
   ```powershell
   npm run dev -- --host 127.0.0.1 --port 5173
   ```
   Ứng dụng hoạt động tại: `http://127.0.0.1:5173/`

---

## IV. CHẠY BỘ KIỂM THỬ TỰ ĐỘNG (AUTOMATED TEST SUITES)

- **Kiểm thử tích hợp Backend Đợt 01 (54/54 tests):**
  ```powershell
  node frontend/tests/batch_01_backend_integration_test.mjs
  ```
- **Kiểm thử Regression Giao diện Tổ chức & Bảo mật (51/51 tests):**
  ```powershell
  node frontend/tests/batch_06_org_security_billing_test.mjs
  ```
- **Kiểm tra trạng thái dữ liệu trong database:**
  ```powershell
  python frontend/tests/verify_db_state.py
  ```

