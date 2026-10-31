# DEPLOYMENT GUIDE & DEVOPS RUNBOOK — MUNASHI TOOLBOX

**Tiêu chuẩn triển khai:** Containerized Docker Compose / Kubernetes Ready  
**Môi trường:** Production / Staging / Local Development  
**Trạng thái:** APPROVED / BASELINED  

---

## 1. YÊU CẦU PHẦN CỨNG & HẠ TẦNG (SYSTEM REQUIREMENTS)

| Thành phần | Cấu hình tối thiểu (Development) | Cấu hình khuyến nghị (Production) |
|---|---|---|
| **CPU** | 2 Cores | 4 Cores trở lên |
| **RAM** | 4 GB | 8 GB - 16 GB |
| **Disk** | 20 GB SSD | 100 GB SSD NVMe (tùy thuộc lượng ảnh/ghi âm) |
| **Hệ điều hành** | Windows 11 / Ubuntu 22.04 LTS / macOS | Ubuntu 22.04 / 24.04 LTS |
| **Runtime** | Docker Desktop 29+, Python 3.12+, Node.js 20+ | Docker Engine & Docker Compose v2.20+ |

---

## 2. KIẾN TRÚC COMPOSE CONTAINER DỊCH VỤ

Hệ thống được đóng gói thành các dịch vụ độc lập trong `docker/docker-compose.yml`:
1. `munashi-db`: PostgreSQL 16 tích hợp PostGIS extension.
2. `munashi-redis`: Redis 7.x phục vụ Cache và Celery Broker.
3. `munashi-backend`: Django 5.x REST Framework API server chạy qua Gunicorn / Uvicorn.
4. `munashi-worker`: Celery worker xử lý xuất file Excel, Webhook và AI jobs.
5. `munashi-beat`: Celery beat quản lý các tác vụ định kỳ (dọn dẹp file tạm, kiểm tra sức khỏe).
6. `munashi-frontend`: Nginx phục vụ Single Page Application (React / Tailwind) và Reverse Proxy.

---

## 3. QUY TRÌNH CÀI ĐẶT & KHỞI CHẠY HỆ THỐNG

### Bước 1: Sao chép tệp cấu hình môi trường
```bash
cd F:\Toolbox
cp .env.example .env
```
Điền các giá trị bảo mật vào tệp `.env`:
- `SECRET_KEY`: Chuỗi ngẫu nhiên tối thiểu 50 ký tự.
- `POSTGRES_DB`: `munashi_db`
- `POSTGRES_USER`: `munashi_user`
- `POSTGRES_PASSWORD`: Mật khẩu mạnh cho CSDL.
- `ALLOWED_HOSTS`: Tên miền hoặc IP máy chủ (`localhost,127.0.0.1,api.munashi.org`).

### Bước 2: Khởi động toàn bộ cụm dịch vụ bằng Docker Compose
```bash
docker compose -f docker/docker-compose.yml up -d --build
```

### Bước 3: Chạy Database Migrations
```bash
docker compose -f docker/docker-compose.yml exec munashi-backend python manage.py migrate
```

### Bước 4: Tạo tài khoản Quản trị tối cao (Superuser)
```bash
docker compose -f docker/docker-compose.yml exec munashi-backend python manage.py createsuperuser
```

### Bước 5: Nạp dữ liệu kiểm thử chuẩn (Development & Testing Seeding)
```bash
docker compose -f docker/docker-compose.yml exec munashi-backend python manage.py seed_munashi_test_data
```

---

## 4. CHIẾN LƯỢC SAO LƯU & PHỤC HỒI DỮ LIỆU (BACKUP & RESTORE)

### 4.1. Lệnh sao lưu cơ sở dữ liệu (Database Backup)
```bash
docker compose -f docker/docker-compose.yml exec -T munashi-db pg_dump -U munashi_user -Fc munashi_db > backup_$(date +%Y%m%d_%H%M%S).dump
```

### 4.2. Lệnh phục hồi cơ sở dữ liệu (Database Restore)
```bash
cat backup_file.dump | docker compose -f docker/docker-compose.yml exec -T munashi-db pg_restore -U munashi_user -d munashi_db --clean --if-exists
```

### 4.3. Kiểm tra trạng thái hoạt động (Healthcheck Endpoints)
- API Health Status: `GET http://localhost:8000/api/v1/admin/health/`
- Trả về mã HTTP 200 OK kèm trạng thái kết nối PostgreSQL và Redis:
  ```json
  {
    "status": "healthy",
    "database": "connected",
    "postgis": "enabled",
    "redis": "connected",
    "celery_workers": 2,
    "timestamp": "2026-10-31T15:30:00Z"
  }
  ```

