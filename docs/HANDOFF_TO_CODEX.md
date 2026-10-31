# HANDOVER & DEVELOPMENT ROADMAP (M00 -> M01) — MUNASHI TOOLBOX

**Từ:** Principal Software Architect & DevOps Lead  
**Đến:** Toàn bộ Đội ngũ Kỹ thuật & QA Automation  
**Giai đoạn:** Hoàn thành M00 -> Chuyển giao sang M01  
**Ngày:** 31/10/2026  

---

## 1. TỔNG KẾT KẾT QUẢ GIAI ĐOẠN M00
1. **Rà soát hiện trạng thực tế:**
   - Thư mục `F:\Toolbox` đã được thiết lập làm không gian làm việc chính thức.
   - Toàn bộ bộ tài liệu bàn giao, đặc tả kiến trúc, ERD, API contract, ma trận tiến độ đã được thiết lập đầy đủ tại `F:\Toolbox\docs` và thư mục gốc.
2. **Quyết định kiến trúc chuẩn:**
   - **Phương án B (Custom Architecture)** được phê duyệt chính thức: Django 5.x + DRF + PostgreSQL (JSONB + PostGIS) + Redis + Celery + `pyxform` (Apache-2.0) + OpenRosa Protocol v1.0.
   - Giải quyết triệt để rủi ro pháp lý AGPL-3.0 của KPI KoboToolbox gốc, đồng thời tiết kiệm 60-70% tài nguyên máy chủ.
3. **Kế hoạch hành động Sprint M01 (Infrastructure & Authentication):**
   - Thiết lập cấu trúc dự án `backend/` với Django và Django REST Framework.
   - Dựng cấu hình Docker Compose (`docker/docker-compose.yml`) cho PostgreSQL 16 (PostGIS), Redis 7.x, Backend API và Celery Worker.
   - Khởi tạo Custom User model (`AbstractBaseUser`), quản lý JWT (Access & Refresh), TOTP MFA và API Tokens.
   - Chạy migrations và thực thi bộ kiểm thử cho Module 01.
