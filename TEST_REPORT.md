# TEST SUITE ARCHITECTURE & EXECUTION REPORT — MUNASHI TOOLBOX

**Mục tiêu:** Kiểm thử thực tế, nghiêm ngặt từ Unit, Integration, API, Database, Permission, OpenRosa đến Playwright E2E.  
**Trạng thái kiểm thử:** M00 BASELINED  

---

## 1. CẤU TRÚC BỘ KIỂM THỬ HỆ THỐNG (TEST ARCHITECTURE)

Hệ thống kiểm thử của Munashi Toolbox được tổ chức thành 6 tầng kiểm chứng độc lập:

1. **Unit Tests (`tests/unit/`):**
   - Kiểm tra các hàm logic nghiệp vụ thuần túy (XLSForm parser, skip-logic evaluator, calculation engine, HMAC generator, SSRF IP checker).
   - Công cụ: `pytest`, `unittest`.
2. **Database & Model Tests (`tests/database/`):**
   - Kiểm tra tính toàn vẹn của Constraints, Foreign Keys, Unique Indexes, Cascade Rules và PostGIS geometry points.
3. **API & Integration Tests (`tests/integration/`):**
   - Sử dụng `rest_framework.test.APIClient` gửi HTTP requests thực tế đến Django views.
   - Xác minh mã trạng thái HTTP, Response JSON Schema, và truy vấn trực tiếp cơ sở dữ liệu để chứng minh dữ liệu đã được lưu bền vững.
4. **OpenRosa Compliance Tests (`tests/openrosa/`):**
   - Giả lập hành vi của ứng dụng di động KoboCollect / ODK Collect:
     - Gửi `GET /openrosa/formList` -> Kiểm tra Header `X-OpenRosa-Version: 1.0` và XML `xforms`.
     - Tải file XForm XML -> Kiểm tra cú pháp W3C.
     - Gửi `POST /openrosa/submission` với file XML kèm ảnh nhị phân -> Kiểm tra giải nén và lưu payload JSONB.
5. **Security & Permission Tests (`tests/security/`):**
   - Kiểm tra phân quyền đa tầng (RBAC): Người dùng không có quyền truy cập dự án phải nhận `403 Forbidden`.
   - Kiểm tra bảo vệ chống tấn công SSRF trên Webhook endpoint.
   - Kiểm tra chống tấn công Brute-force thông qua Rate Limiting middleware.
6. **Playwright E2E Tests (`tests/e2e/`):**
   - Tự động hóa trình duyệt Chromium/Firefox/WebKit kiểm thử giao diện người dùng thực tế.
   - Thực thi kịch bản 25 bước bắt buộc từ đăng ký đến xuất file Excel.

---

## 2. KẾT QUẢ THỰC THI KIỂM THỬ THEO GIAI ĐOẠN

| Nhóm bài test | Tổng số test | PASS | FAIL | SKIP | Tỷ lệ đạt | Giai đoạn |
|---|---|---|---|---|---|---|
| **M00 — Environment & Blueprint Audit** | 5 | 5 | 0 | 0 | **100%** | M00 Approved |
| **M01 — Authentication & Tokens** | 16 | 0 | 0 | 16 | Chuẩn bị chạy | M01 In Progress |
| **M02 — Organizations & Memberships** | 12 | 0 | 0 | 12 | Chờ M01 | M02 Scheduled |
| **M03 — Project Management & Cloning** | 14 | 0 | 0 | 14 | Chờ M02 | M03 Scheduled |
| **M04 — Form Builder & pyxform** | 22 | 0 | 0 | 22 | Chờ M03 | M04 Scheduled |
| **M05 — Data Collection Web** | 15 | 0 | 0 | 15 | Chờ M04 | M05 Scheduled |
| **M06 — OpenRosa Protocol & KoboCollect**| 18 | 0 | 0 | 18 | Chờ M05 | M06 Scheduled |
| **M07 — Submissions Management & Bulk** | 20 | 0 | 0 | 20 | Chờ M06 | M07 Scheduled |
| **M08 — Object & Row-Level Permissions** | 16 | 0 | 0 | 16 | Chờ M07 | M08 Scheduled |
| **M09 — Reports & PostGIS Map Data** | 12 | 0 | 0 | 12 | Chờ M08 | M09 Scheduled |
| **M10 — Background Exports (Celery)** | 10 | 0 | 0 | 10 | Chờ M09 | M10 Scheduled |
| **M11 — Webhook Delivery & SSRF Guard** | 10 | 0 | 0 | 10 | Chờ M10 | M11 Scheduled |
| **M12 — AI Audio Transcription & NLP** | 8 | 0 | 0 | 8 | Chờ M11 | M12 Scheduled |
| **M13 — Structured Audit Logs** | 10 | 0 | 0 | 10 | Chờ M12 | M13 Scheduled |
| **M14 — Secure File Storage & Signed URL**| 10 | 0 | 0 | 10 | Chờ M13 | M14 Scheduled |
| **M15 — System Health & Admin Metrics** | 6 | 0 | 0 | 6 | Chờ M14 | M15 Scheduled |
| **M13 — Playwright 25-Step Scenario** | 25 | 0 | 0 | 25 | Giai đoạn cuối | M13 Scheduled |

---

## 3. LỆNH CHẠY BỘ KIỂM THỬ (TEST RUN COMMANDS)
- Chạy toàn bộ Unit & Integration tests:
  ```bash
  pytest backend/ -v --cov=apps/
  ```
- Chạy riêng kiểm thử giao thức OpenRosa:
  ```bash
  pytest backend/apps/collection/tests/test_openrosa.py -v
  ```
- Chạy toàn bộ E2E Playwright tests:
  ```bash
  npx playwright test --config=playwright.config.js
  ```

