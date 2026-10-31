# MUNASHI TOOLBOX — KNOWN LIMITATIONS & ROADMAP

## I. HIỆN TRẠNG ĐÃ HOÀN TẤT (PHASE 2 BATCH 01)
Các module nền tảng đã hoàn thành tích hợp backend, cơ sở dữ liệu thật, API thật và kiểm thử E2E:
1. **Module 01: Infrastructure & Database** — Django 6.1 + DRF + SQLite/PostgreSQL Dual-Engine + Health Check + OpenAPI 3.0.
2. **Module 02: Authentication & Security** — Register, Login, Logout, JWT, TOTP MFA, API Tokens, Audit Logging.
3. **Module 03: Organization & RBAC** — Tổ chức, Thành viên, Phân quyền 4 cấp, Lời mời, Quota định mức.

---

## II. GIỚI HẠN VÀ KẾ HOẠCH NÂNG CẤP TRONG CÁC ĐỢT TIẾP THEO

1. **Module 04: Project Management & Module 05: Form Asset:**
   - Hiện tại các dự án (Projects) và biểu mẫu (Form Schema) tại frontend đang sử dụng Mock Service Adapter lưu trên `localStorage`.
   - Sẽ được chuyển đổi sang Model `Project`, `FormAsset`, `FormVersion` trong Đợt 02.
2. **Module 06: Form Engine Integration:**
   - Form Builder và Survey Engine đã hoàn thiện thuật toán tương thích XLSForm tại frontend.
   - PoC tích hợp với `pyxform` trên backend sẽ hoàn thiện trong Đợt 02 để hỗ trợ parse trực tiếp file Excel `.xlsx` sang XForm XML và JSON Schema.
3. **Module 08: Submission Management & Media:**
   - Dữ liệu gửi phiếu điều tra thực địa hiện lưu cục bộ trong `munashi_toolbox_submissions`.
   - Sẽ được kết nối API nhận bản ghi thực tế `/api/v1/submissions/` trong Đợt 03.
4. **Module 10: OpenRosa Protocol:**
   - Chuẩn bị tiếp nhận trực tiếp dữ liệu từ KoboCollect trong Đợt 04.
