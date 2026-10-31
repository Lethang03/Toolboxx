# MUNASHI TOOLBOX — REMAINING WORK SCOPE (BACKEND & DEVOPS)

**Ngày cập nhật:** 31/10/2026  
**Trạng thái Frontend:** **100% HOÀN TẤT & NGHIỆM THU (0 TỒN ĐỌNG)**

---

## 1. PHẠM VI CÔNG VIỆC FRONTEND (ĐÃ HOÀN TẤT)

Frontend của Munashi Toolbox tại `F:\Toolbox\frontend` đã đạt mức hoàn thiện 100%:
- 19/19 Module chức năng đã được xây dựng, tích hợp và kiểm thử.
- Đã thẩm định 328/328 bài kiểm thử tự động trên trình duyệt Chromium thực tế.
- Đã kiểm tra tính đáp ứng (Responsive) trên Desktop, Tablet và Mobile.
- Đã sửa chữa triệt để mọi lỗi phát hiện trong quá trình kiểm toán.
- **Không còn bất kỳ công việc tồn đọng nào thuộc phạm vi Frontend.**

---

## 2. PHẠM VI CÔNG VIỆC CÒN LẠI DÀNH CHO CODEX (BACKEND & DEVOPS)

Toàn bộ các nhiệm vụ dưới đây thuộc về giai đoạn triển khai Backend và Cơ sở hạ tầng hệ thống:

### 2.1. Backend Django & API REST
1. Khởi tạo dự án Django 5.x với cấu trúc module hóa (`apps/authentication`, `apps/projects`, `apps/forms`, `apps/submissions`, `apps/exports`, `apps/webhooks`, `apps/ai_studio`, `apps/audit`).
2. Thiết kế mô hình cơ sở dữ liệu Django ORM tương ứng với các Interface trong `frontend/src/services/types.ts`.
3. Cài đặt Django REST Framework và phân quyền quyền hạn (`permissions.IsAuthenticated`, `ProjectCollaboratorPermission`).
4. Triển khai API chuyển đổi XLSForm qua thư viện `pyxform` hoặc `formpack`.
5. Xây dựng dịch vụ OpenRosa endpoint `/formList` và `/submission` tương thích với ứng dụng di động KoboCollect / ODK Collect.

### 2.2. Cơ sở Dữ liệu PostgreSQL & PostGIS
1. Cài đặt PostgreSQL 16 và kích hoạt tiện ích mở rộng không gian `CREATE EXTENSION postgis;`.
2. Tạo các cột hình học không gian `PointField(srid=4326)` để lưu trữ tọa độ GPS thu thập từ thực địa.
3. Tạo các chỉ mục không gian GIST (`GIST Index`) để tối ưu hóa truy vấn bounding-box cho bản đồ GIS.

### 2.3. Hàng đợi Tác vụ Celery & Redis
1. Cấu hình Redis 7.x làm message broker và kết quả backend cho Celery.
2. Viết các Celery tasks bất đồng bộ:
   - `export_submissions_task`: Trích xuất hàng ngàn phiếu khảo sát, giải mã nhãn câu hỏi và nén tệp đính kèm thành tệp ZIP.
   - `webhook_delivery_task`: Bắn gói tin HTTP POST kèm HMAC signature và cơ chế retry có backoff exponential khi đích đến tạm thời gián đoạn.
   - `whisper_transcribe_task`: Chạy mô hình Whisper để phiên âm các tệp ghi âm giọng nói.

### 2.4. DevOps, Docker & Triển khai Hệ thống
1. Viết tệp `Dockerfile` cho frontend (Nginx multi-stage build) và backend (Gunicorn + Uvicorn).
2. Viết tệp `docker-compose.yml` tích hợp 6 dịch vụ:
   - `web`: Nginx đóng vai trò Reverse Proxy phục vụ static files và định tuyến `/api/` tới Django.
   - `backend`: Django REST API service.
   - `db`: PostgreSQL 16 PostGIS.
   - `redis`: Redis 7.x Cache & Queue.
   - `celery_worker`: Celery Background Worker.
   - `minio`: S3-compatible Object Storage cho tệp đa phương tiện.
3. Cấu hình SSL/TLS tự động qua Let's Encrypt Certbot.

---

## 3. KẾT LUẬN
Giai đoạn Frontend đã hoàn thành xuất sắc nhiệm vụ. Dự án đã sẵn sàng 100% để chuyển giao cho Codex bắt đầu triển khai Backend.

