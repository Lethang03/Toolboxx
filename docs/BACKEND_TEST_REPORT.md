# MUNASHI TOOLBOX — BACKEND & INTEGRATION TEST REPORT
# BÁO CÁO NGHIỆM THU KIỂM THỬ BACKEND ĐỢT 01 (54/54 TESTS PASS)

**Thời điểm thực thi:** 2026-10-31 23:43:56  
**Môi trường:** Python 3.14.7, Django 6.1.2, Chromium Headless (Playwright Automation)  
**Địa chỉ dịch vụ:** Backend `http://127.0.0.1:8000`, Frontend `http://127.0.0.1:5173`  
**Kịch bản thực thi:** `frontend/tests/batch_01_backend_integration_test.mjs`  
**Kết quả tổng thể:** ✅ **54 / 54 TESTS PASS (100%)**

---

## I. BẢNG TỔNG HỢP KẾT QUẢ THEO MODULE

| Nhóm Kiểm Thử | Số Bài Test | Kết Quả | Chi Tiết |
| :--- | :---: | :---: | :--- |
| **Section 1: Module 01 — Infrastructure & DB** | 7 | **PASS (7/7)** | Health check API, độ trễ DB (1.67ms), Python 3.14, Swagger UI, OpenAPI 3 schema |
| **Section 2: Module 02 — Auth & Security (API)** | 21 | **PASS (21/21)** | Đăng ký tài khoản, JWT generation, Chống trùng email, Đăng nhập sai pass (401), Xác thực thành công (200), `/auth/me/`, Cập nhật profile, Quản lý & Thu hồi API token, TOTP setup, Mã backup 8 số, TOTP verify thực tế |
| **Section 3: Module 03 — Organization & RBAC (API)**| 16 | **PASS (16/16)** | Tạo tổ chức, Quyền owner tự động, Chặn người ngoài (403), Mời thành viên, Token lời mời, Chấp nhận lời mời, Chặn quyền Viewer (403), Nâng quyền Admin (200), Admin cập nhật thông tin, Quota tài nguyên |
| **Section 4: Real Browser UI Integration (Playwright)**| 6 | **PASS (6/6)** | Đăng nhập form UI, Dashboard load thành công, Trang Quản trị Tổ chức, Mở modal tạo tổ chức, Render card tổ chức mới trên UI, Quản lý API token trên UI Profile |
| **Section 5: Database Durability & Server Restart** | 4 | **PASS (4/4)** | Kiểm tra trực tiếp bảng DB (13 Users, 12 Orgs, 78 Audit events), Tái đăng nhập tài khoản sau lưu trữ |
| **TỔNG CỘNG** | **54** | **PASS (54/54)** | **100% ĐẠT TIÊU CHUẨN NGHIỆM THU** |

---

## II. CHI TIẾT CÁC BÀI TEST ĐÃ VƯỢT QUA

```text
--- SECTION 1: MODULE 01 — INFRASTRUCTURE & DATABASE ---
✅ [PASS] 1.01 Backend Health Check responds with HTTP 200 OK
✅ [PASS] 1.02 Overall system status is "healthy"
✅ [PASS] 1.03 Database engine connection status is "healthy"
✅ [PASS] 1.04 Database latency metric measured and returned
✅ [PASS] 1.05 Python 3.14 runtime engine confirmed
✅ [PASS] 1.06 OpenAPI Swagger UI documentation endpoint responds with HTTP 200 OK
✅ [PASS] 1.07 OpenAPI 3.0 schema generation endpoint responds with HTTP 200 OK

--- SECTION 2: MODULE 02 — AUTHENTICATION & SECURITY (API LEVEL) ---
✅ [PASS] 2.01 Register User A returns HTTP 201 Created
✅ [PASS] 2.02 User A email stored correctly in database
✅ [PASS] 2.03 JWT Access Token generated for User A
✅ [PASS] 2.04 Register with duplicate email is safely rejected with HTTP 400
✅ [PASS] 2.05 Login with incorrect password rejected with HTTP 401 Unauthorized
✅ [PASS] 2.06 Login User A returns HTTP 200 OK
✅ [PASS] 2.07 User A profile returned with matching full name
✅ [PASS] 2.08 Authenticated GET /auth/me/ returns HTTP 200 OK
✅ [PASS] 2.09 Authenticated user ID matches login record
✅ [PASS] 2.10 Update profile endpoint returns HTTP 200 OK
✅ [PASS] 2.11 Phone number updated in database
✅ [PASS] 2.12 Create API Token returns HTTP 201 Created
✅ [PASS] 2.13 Secure random API token issued with msh_tok_ prefix
✅ [PASS] 2.14 List API Tokens returns HTTP 200 OK
✅ [PASS] 2.15 Newly created token present in tokens list
✅ [PASS] 2.16 Revoke API Token returns HTTP 200 OK
✅ [PASS] 2.17 MFA Setup returns HTTP 200 with TOTP secret and backup codes
✅ [PASS] 2.18 Base32 TOTP secret returned
✅ [PASS] 2.19 8 one-time backup recovery codes generated
✅ [PASS] 2.20 Real TOTP verification succeeds with HTTP 200 OK
✅ [PASS] 2.21 MFA state successfully confirmed and enabled on user account

--- SECTION 3: MODULE 03 — ORGANIZATION & RBAC (API LEVEL) ---
✅ [PASS] 3.01 Create Organization returns HTTP 201 Created
✅ [PASS] 3.02 Organization name matches created entity
✅ [PASS] 3.03 User A established as organization owner
✅ [PASS] 3.04 List Organization Members returns HTTP 200 OK
✅ [PASS] 3.05 Owner membership record verified
✅ [PASS] 3.06 Register User B returns HTTP 201 Created
✅ [PASS] 3.07 Non-member User B safely denied organization access with HTTP 403 Forbidden
✅ [PASS] 3.08 Invite User B returns HTTP 201 Created
✅ [PASS] 3.09 Cryptographic invitation token generated
✅ [PASS] 3.10 User B accepts invitation with HTTP 200 OK
✅ [PASS] 3.11 User B now accesses organization details with HTTP 200 OK
✅ [PASS] 3.12 Viewer role mutation rejected with HTTP 403 Forbidden
✅ [PASS] 3.13 User A promotes User B to "admin" with HTTP 200 OK
✅ [PASS] 3.14 Promoted Admin User B successfully updates organization settings
✅ [PASS] 3.15 Organization resource usage quotas endpoint returns HTTP 200 OK
✅ [PASS] 3.16 Organization members quota correctly reflects 2 active members

--- SECTION 4: REAL BROWSER UI INTEGRATION (PLAYWRIGHT) ---
✅ [PASS] 4.01 Login page renders email input field
✅ [PASS] 4.02 Dashboard loads successfully for authenticated user
✅ [PASS] 4.03 Organizations management page renders "#btn-open-create-org"
✅ [PASS] 4.04 Create organization modal opens with "#input-org-name"
✅ [PASS] 4.05 Newly created organization rendered in browser UI card list
✅ [PASS] 4.06 Profile page renders API Token creation button

--- SECTION 5: DATABASE DURABILITY & BACKEND RESTART VERIFICATION ---
✅ [PASS] 5.01 Database holds 13 persistent user records
✅ [PASS] 5.02 Database holds 12 persistent organization records
✅ [PASS] 5.03 Database holds 78 persistent audit events
✅ [PASS] 5.04 Post-persistence re-login User B succeeds with HTTP 200 OK
```

---

# BÁO CÁO NGHIỆM THU KIỂM THỬ BACKEND ĐỢT 02 (40/40 TESTS PASS)

**Thời điểm thực thi:** 2026-10-31 23:55:02  
**Môi trường:** Python 3.14.7, Django 6.1.2, Chromium Headless (Playwright Automation)  
**Địa chỉ dịch vụ:** Backend `http://127.0.0.1:8000`, Frontend `http://127.0.0.1:5173`  
**Kịch bản thực thi:** `frontend/tests/batch_02_backend_integration_test.mjs`  
**Kết quả tổng thể:** ✅ **40 / 40 TESTS PASS (100%)**

## BẢNG TỔNG HỢP KẾT QUẢ ĐỢT 02
| Nhóm Kiểm Thử | Số Bài Test | Kết Quả | Chi Tiết |
| :--- | :---: | :---: | :--- |
| **Section 0: Auth Setup** | 1 | **PASS (1/1)** | Xác thực admin lấy Bearer token |
| **Section 1: Module 04 — Project Management (API)** | 24 | **PASS (24/24)** | Danh sách dự án, Tạo dự án, Chi tiết theo ID, Sửa thông tin, Nhân bản dự án (Clone), Xóa tạm vào thùng rác, Khôi phục thùng rác, Thêm cộng tác viên phân quyền hàng (row-level), Chuyển quyền sở hữu |
| **Section 2: Module 05 — Form Asset & Versioning (API)** | 7 | **PASS (7/7)** | Truy xuất Schema, Cập nhật câu hỏi phức tạp (select_one, decimal, geopoint), Triển khai biểu mẫu (Deploy), Lưu snapshot cố định (v2.1) |
| **Section 3: Real Browser UI Integration (Playwright)** | 4 | **PASS (4/4)** | Load dự án lên Dashboard, Modal tạo dự án mới, Chuyển hướng tới trang chi tiết, Render nút Form Builder "Thêm câu hỏi" |
| **Section 4: Database Durability & Persistence** | 4 | **PASS (4/4)** | Lưu trữ bền vững (9 Dự án, 9 Biểu mẫu, 3 Bản chụp phiên bản, 3 Quyền cộng tác viên) |
| **TỔNG CỘNG ĐỢT 02** | **40** | **PASS (40/40)** | **100% ĐẠT TIÊU CHUẨN NGHIỆM THU** |

## TỔNG KẾT TOÀN DIỆN LŨY KẾ (ĐỢT 01 + ĐỢT 02)
- **Tổng số kịch bản kiểm thử đã thực thi và nghiệm thu:** **94 / 94 TESTS PASS (100%)**
- **Độ tin cậy hệ thống:** 100% kịch bản chạy trên trình duyệt Chromium thực tế và API Django thực tế.
