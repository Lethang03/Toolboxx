# BACKEND ARCHITECTURE SPECIFICATION — MUNASHI TOOLBOX

**Phiên bản:** 1.0.0  
**Tác giả:** Principal Software Architect & DevOps Lead  
**Trạng thái:** APPROVED / BASELINED  
**Hệ thống mục tiêu:** Tương thích chuẩn KoboToolbox / OpenRosa / XLSForm / ODK  

---

## 1. TỔNG QUAN KIẾN TRÚC HỆ THỐNG

Munashi Toolbox được thiết kế theo kiến trúc **Layered Clean Architecture** kết hợp **Event-Driven Asynchronous Processing**, đảm bảo tính mở rộng cao, an toàn pháp lý (không dính AGPL-3.0 copyleft) và tương thích hoàn toàn 100% với các giao thức tiêu chuẩn quốc tế:
- **OpenRosa Protocol v1.0** (dành cho ứng dụng di động KoboCollect / ODK Collect).
- **XLSForm / XForm Standard** (biên dịch, kiểm tra ràng buộc, skip-logic, calculation).
- **RESTful API v2 / OpenAPI 3.0** (kết nối Frontend Antigravity và tích hợp hệ thống bên thứ ba).

### 1.1. Sơ đồ kiến trúc tổng thể (System Architecture Topology)

```mermaid
flowchart TD
    subgraph Clients["Clients Layer"]
        WebUI["Frontend Web (Antigravity UI)<br/>React 18 / Tailwind / Vite"]
        MobileApp["Mobile Data Collectors<br/>KoboCollect / ODK Collect (Android)"]
        ThirdParty["Third-Party Integrations<br/>API Consumers / Webhook Subscribers"]
    end

    subgraph Gateway["API Gateway & Reverse Proxy"]
        Nginx["Nginx Reverse Proxy / SSL Terminator<br/>Rate Limiting / Static Caching / Security Headers"]
    end

    subgraph BackendCore["Application Server (Django REST Framework 5.x)"]
        AuthModule["Module 01: Auth & MFA & Tokens"]
        OrgModule["Module 02: Users, Orgs & RBAC"]
        ProjectModule["Module 03: Projects & Sharing"]
        FormEngine["Module 04: Form Builder & pyxform Engine"]
        CollectionModule["Module 05: Data Collection Web Hook"]
        OpenRosaModule["Module 06: OpenRosa Server<br/>(/formList, /submission, Device Auth)"]
        SubMgmtModule["Module 07: Submissions CRUD & Filtering"]
        PermModule["Module 08: Row-Level & Object Permissions"]
        ReportMapModule["Module 09: Statistics & PostGIS Maps API"]
        AuditModule["Module 13: Structured Audit Logger"]
        FileModule["Module 14: Storage & Media Access Manager"]
        AdminModule["Module 15: System Admin & Metrics"]
    end

    subgraph AsyncWorkers["Background Jobs Layer (Celery 5.x)"]
        ExportWorker["Module 10: XLSX / CSV / GeoJSON Exporter"]
        WebhookWorker["Module 11: Webhook Dispatcher (SSRF-Safe, Retry)"]
        AIWorker["Module 12: AI Pipeline (Audio Whisper, Translation, NLP)"]
    end

    subgraph DataStorage["Data & State Persistence Layer"]
        Postgres[("PostgreSQL 16 + PostGIS<br/>- Relational Entities<br/>- JSONB Dynamic Submissions<br/>- Spatial Geometries (GPS)")]
        RedisDB[("Redis 7.x<br/>- Celery Message Broker<br/>- Result Backend<br/>- Session & Rate Limit Cache")]
        ObjectStore[("Object Storage (S3 / MinIO)<br/>- Survey Attachments (Photos, Audio)<br/>- Export Files<br/>- Form XMLs")]
    end

    WebUI -->|REST API JSON / HTTPS| Nginx
    ThirdParty -->|REST API / Token Auth| Nginx
    MobileApp -->|OpenRosa HTTP Basic/Digest/Bearer| Nginx

    Nginx --> AuthModule
    Nginx --> FormEngine
    Nginx --> OpenRosaModule
    Nginx --> SubMgmtModule
    Nginx --> ReportMapModule
    Nginx --> FileModule

    BackendCore -->|SQL Queries & JSONB Operations| Postgres
    BackendCore -->|Queue Async Tasks| RedisDB
    BackendCore -->|File Upload / Signed URLs| ObjectStore

    RedisDB --> AsyncWorkers
    AsyncWorkers -->|Query & Update Status| Postgres
    AsyncWorkers -->|Save Generated Files| ObjectStore
    WebhookWorker -->|Outgoing Webhook Requests| ThirdParty
```

---

## 2. CHI TIẾT CÁC PHÂN HỆ NỀN TẢNG (CORE SUBSYSTEMS)

### 2.1. Phân hệ Form Engine & XLSForm Compiler (Module 04)
- **Cơ chế lưu trữ:**
  - Form được lưu trữ dưới dạng **Survey Schema JSON** (cấu trúc câu hỏi, nhóm, logic, choices) trong database phục vụ trực tiếp cho Visual Form Builder của Frontend.
  - Khi người dùng bấm **Deploy / Save Version**, Form Engine gọi thư viện `pyxform` (Apache-2.0) để biên dịch sang tài liệu **XForm XML chuẩn W3C / ODK**.
  - XForm XML được kiểm tra cú pháp (syntax validation), ràng buộc chu trình (circular dependency validation trong skip logic / calculation), sau đó lưu trữ có versioning kèm hash MD5.
- **Tính toán và Skip Logic:**
  - Hỗ trợ đầy đủ các biểu thức logic: `relevant` (skip logic), `constraint` (validation), `calculation` (tính toán tự động), `choice_filter` (lọc danh mục phụ thuộc), `repeat_count` (lặp động).

### 2.2. Phân hệ OpenRosa Protocol & KoboCollect Integration (Module 06 & M08)
- Cung cấp các endpoint chuẩn của giao thức OpenRosa v1.0:
  1. `GET /openrosa/formList`: Trả về danh sách XML các biểu mẫu đã publish của dự án, kèm theo URL download và mã băm `hash="md5:..."`.
  2. `GET /openrosa/forms/<form_id>/form.xml`: Cho phép KoboCollect tải về định dạng XForm XML của biểu mẫu.
  3. `POST /openrosa/submission`: Nhận gói tin submission đa phần (`multipart/form-data`) chứa file XML dữ liệu và các file đính kèm đa phương tiện (ảnh chụp, file ghi âm, chữ ký).
- Trả về mã HTTP `201 Created` kèm header chuẩn `X-OpenRosa-Version: 1.0` và XML thông báo thành công theo khuyến nghị ODK.

### 2.3. Phân hệ Lưu trữ Dữ liệu Submission (Module 05 & 07)
- **Chiến lược Schema lai (Hybrid Schema):**
  - **Relational Columns:** `id` (UUIDv4), `project_id`, `form_id`, `version`, `submitted_by`, `submission_uuid`, `status` (approved, pending, rejected, flagged), `created_at`, `updated_at`.
  - **JSONB Column (`payload`):** Lưu trữ toàn bộ dữ liệu trả lời khảo sát động theo cấu trúc cây (tree structure) hỗ trợ repeat groups lồng nhau không giới hạn cấp độ.
  - **PostGIS Column (`geom`):** Tự động trích xuất tọa độ GPS từ câu hỏi kiểu `geopoint` (`ST_SetSRID(ST_MakePoint(lon, lat), 4326)`), cho phép lập chỉ mục không gian `GIST` để truy vấn bản đồ siêu tốc.

### 2.4. Phân hệ Phân quyền Đa tầng (Module 08)
- Mô hình kết hợp **RBAC (Role-Based Access Control)** và **Row-Level Security (RLS)**:
  - Cấp độ Hệ thống: SuperAdmin, Staff, User.
  - Cấp độ Tổ chức (Organization): Owner, Admin, Member, Guest.
  - Cấp độ Dự án (Project): Manager, Form Designer, Data Collector (chỉ được gửi bài), Data Analyst (chỉ được xem và xuất dữ liệu), Viewer.
  - Cấp độ Submission: Phân quyền xem bản ghi dựa trên người gửi (`submitted_by == user` hoặc nhóm quyền khu vực/đơn vị).

### 2.5. Phân hệ Tác vụ Nền & Xử lý AI (Module 10, 11, 12)
- **Celery Worker Architecture:**
  - Hàng đợi `exports`: Xử lý streaming dữ liệu ra file XLSX (sử dụng `openpyxl`), CSV, GeoJSON và nén ZIP cho các tệp đính kèm lớn.
  - Hàng đợi `webhooks`: Phát sinh payload sự kiện khi có submission mới, gửi kèm HMAC-SHA256 signature, cơ chế retry tự động theo exponential backoff (1m, 5m, 15m, 1h), bảo vệ SSRF tuyệt đối (chặn IP private/loopback RFC 1918).
  - Hàng đợi `ai_processing`: Xử lý chuyển đổi giọng nói thành văn bản (Speech-to-Text) qua OpenAI Whisper hoặc Gemini API, dịch thuật và phân tích cảm xúc định tính.

---

## 3. CƠ CẤU THƯ MỤC DỰ ÁN (CANONICAL DIRECTORY LAYOUT)

```
F:\Toolbox\
├── backend\
│   ├── config\                # Django Core Configuration (settings, urls, wsgi, asgi)
│   ├── apps\
│   │   ├── authentication\    # M01: Auth, Sessions, MFA, API Tokens
│   │   ├── accounts\          # M02: Users, Organizations, Memberships, Roles
│   │   ├── projects\          # M03: Projects CRUD, Sharing, Versioning
│   │   ├── forms\             # M04: Form Builder Models, pyxform Compiler, Validator
│   │   ├── collection\        # M05 & M06: Submission Ingestion & OpenRosa Protocol
│   │   ├── submissions\       # M07: Submissions CRUD, Bulk Ops, Validation Status
│   │   ├── permissions\       # M08: Permission Engines, Object-Level Checks
│   │   ├── reports\           # M09: Aggregations, Chart Queries, PostGIS Spatial API
│   │   ├── exporters\         # M10: XLSX, CSV, GeoJSON Streaming Exporters
│   │   ├── webhooks\          # M11: Webhooks Dispatcher & SSRF Guard
│   │   ├── ai_engine\         # M12: Audio Transcription, Translation, NLP
│   │   ├── audit\             # M13: Audit Trail & Mutation Tracing
│   │   ├── media_storage\     # M14: Media Upload, File Access Control, S3 Handler
│   │   └── admin_ops\         # M15: System Metrics, Maintenance, Background Tasks
│   ├── manage.py
│   ├── requirements.txt
│   └── Dockerfile
├── frontend\                  # React 18 / Tailwind CSS / Lucide / Vite
│   ├── src\
│   │   ├── components\
│   │   ├── pages\
│   │   ├── services\          # API Clients (axios / fetch, interceptors)
│   │   ├── hooks\
│   │   └── routes\
│   ├── package.json
│   └── vite.config.js
├── docker\
│   ├── docker-compose.yml     # Multi-container orchestration (App, Postgres, Redis, Celery, Nginx)
│   ├── nginx.conf
│   └── init-db.sql            # PostGIS initialization script
├── tests\
│   ├── unit\
│   ├── integration\
│   ├── openrosa\
│   └── e2e\                   # Playwright E2E test suites
├── docs\                      # Architecture, Handover and Audit Reports
└── [10 Hồ sơ quản lý tiến độ chuẩn]
```

---

## 4. CHIẾN LƯỢC QUẢN TRỊ BẢO MẬT & ĐỘ TIN CẬY
1. **Zero Secret Hardcoding:** 100% bí mật (SECRET_KEY, DB credentials, API keys) được nạp qua biến môi trường (`.env`).
2. **SSRF Guard:** Mọi URL Webhook do người dùng cấu hình đều phải qua bộ lọc kiểm tra DNS và IP, cấm kết nối tới `127.0.0.1`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.169.254`.
3. **Idempotency:** Giao thức nhận submission kiểm tra `submission_uuid` duy nhất để triệt tiêu việc trùng lặp dữ liệu do thiết bị gửi lại nhiều lần khi mạng chập chờn.
4. **Data Isolation:** Kiểm soát truy cập chặt chẽ tại tầng Data Layer (ORM Scope), không bao giờ dựa vào việc ẩn nút bấm ở Frontend.

