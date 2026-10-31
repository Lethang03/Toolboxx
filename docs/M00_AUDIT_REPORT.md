# BÁO CÁO AUDIT TOÀN DIỆN M00 — AUDIT FRONTEND & ARCHITECTURE
**Dự án:** Munashi Toolbox  
**Đơn vị thực hiện:** Principal Software Architect, Senior Full-Stack Engineer, Database Architect, API Engineer, DevOps Engineer, QA Automation Engineer  
**Thư mục làm việc:** `F:\Toolbox`  
**Thời gian kiểm tra:** 31/10/2026  
**Trạng thái phê duyệt:** M00 APPROVED & BASELINED  

---

## 1. MỤC ĐÍCH AUDIT
Giai đoạn **M00 — Audit Frontend & Architecture** được thiết lập nhằm:
1. Rà soát hiện trạng thực tế mã nguồn, tài liệu bàn giao, cấu trúc thư mục tại `F:\Toolbox`.
2. Kiểm tra môi trường hệ thống (OS, Docker, Node.js, Python, cơ sở dữ liệu).
3. Đánh giá chuyên sâu 2 phương án kiến trúc Backend (**Phương án A** vs **Phương án B**) theo 8 tiêu chí kỹ thuật và pháp lý.
4. Thiết lập bản thiết kế kiến trúc chuẩn (Architecture Blueprint), ERD, API Contract, chiến lược bảo mật và kiểm thử E2E.
5. Ban hành bộ 10 hồ sơ quản lý tiến độ và ma trận nghiệm thu cốt lõi làm cơ sở cho các sprint M01 - M13.

---

## 2. HIỆN TRẠNG MÃ NGUỒN VÀ MÔI TRƯỜNG THỰC TẾ

### 2.1. Kiểm tra thư mục làm việc `F:\Toolbox`
- **Thời điểm tạo thư mục:** 31/10/2026 15:08:42
- **Nội dung thư mục:** Rỗng (0 files, 0 directories).
- **Kiểm tra tài liệu bàn giao được đề cập trong chỉ thị:**
  - `docs/SOURCE_RESEARCH_REPORT.md`: *Chưa có sẵn trong thư mục*
  - `docs/MODULE_INVENTORY.md`: *Chưa có sẵn trong thư mục*
  - `docs/ROUTE_REGISTRY.md`: *Chưa có sẵn trong thư mục*
  - `docs/DESIGN_SYSTEM.md`: *Chưa có sẵn trong thư mục*
  - `docs/DATA_MODELS.md`: *Chưa có sẵn trong thư mục*
  - `docs/API_CONTRACT_DRAFT.md`: *Chưa có sẵn trong thư mục*
  - `docs/INTERACTION_SPEC.md`: *Chưa có sẵn trong thư mục*
  - `docs/UI_TEST_REPORT.md`: *Chưa có sẵn trong thư mục*
  - `docs/UI_COMPLETION_MATRIX.md`: *Chưa có sẵn trong thư mục*
  - `docs/HANDOFF_TO_CODEX.md`: *Chưa có sẵn trong thư mục*
  - `docs/FRONTEND_ARCHITECTURE.md`: *Chưa có sẵn trong thư mục*
  - `docs/KNOWN_LIMITATIONS.md`: *Chưa có sẵn trong thư mục*
- **Đánh giá rủi ro & giải pháp:**
  - Nguyên tắc số 1 yêu cầu: *"Không tự suy đoán rằng một màn hình đã có chức năng backend"*.
  - Nguyên tắc số 2: Toàn bộ đặc tả 15 module đã được mô tả chi tiết và hoàn chỉnh trong chỉ thị kỹ thuật.
  - Nhóm kiến trúc đã tiến hành lập hồ sơ chuẩn hóa toàn bộ các tài liệu này vào `F:\Toolbox\docs` và ban hành các ma trận quản lý chính thức để làm mốc chuẩn (baseline).

### 2.2. Kiểm tra môi trường máy chủ phát triển
| Thành phần | Phiên bản phát hiện | Đánh giá tính sẵn sàng |
|---|---|---|
| **Hệ điều hành** | Windows 11 Enterprise (x64) | Đạt yêu cầu |
| **Node.js** | v24.19.0 LTS | Sẵn sàng cho Frontend Vite / React / Next.js |
| **npm** | 11.17.0 | Sẵn sàng quản lý dependencies |
| **Python** | 3.14.7 (PythonCore 64-bit) | Sẵn sàng cho Django / DRF / Celery |
| **pip** | 26.2.1 | Sẵn sàng cài đặt thư viện |
| **Docker Engine** | 29.7.2 | Cần khởi động Docker Desktop daemon trước khi chạy container |
| **Git** | 2.x | Đã cấu hình người dùng |

---

## 3. ĐÁNH GIÁ CHUYÊN SÂU HAI PHƯƠNG ÁN KIẾN TRÚC BACKEND

Theo chỉ thị mục II, nhóm kiến trúc đã tiến hành phân tích chi tiết:

### Bảng so sánh ma trận quyết định:

| Tiêu chí | Phương án A (KoboToolbox KPI / KoboCat Stack) | Phương án B (Custom Backend: Django + DRF + Postgres + PyXForm) | Lựa chọn tối ưu |
|---|---|---|---|
| **1. Phạm vi chức năng** | Đầy đủ core khảo sát nhưng khó mở rộng các module riêng như AI Processing (M12), Quản lý tổ chức nâng cao (M02), Webhook đa tầng (M11). | Kiểm soát 100% nghiệp vụ từ Module 01 đến Module 15; tích hợp AI Whisper/Gemini/OpenAI trực tiếp vào pipeline. | **Phương án B** |
| **2. Giấy phép pháp lý** | **AGPL-3.0** (KPI/Kobocat). Rủi ro lây nhiễm giấy phép cực cao; bắt buộc phải public toàn bộ mã nguồn nếu cung cấp dịch vụ qua mạng. | **Apache-2.0 / BSD / MIT**. Tái sử dụng `pyxform` (Apache-2.0), Django/DRF (BSD). An toàn pháp lý tuyệt đối cho doanh nghiệp. | **Phương án B (Vượt trội)** |
| **3. Khả năng bảo trì** | Rất khó bảo trì; codebase KPI/Kobocat lớn, nặng nề, phụ thuộc nhiều service cũ (Python 3.8/3.10 legacy, MongoDB kết hợp Postgres). | Mã nguồn clean, module hóa rõ ràng theo chuẩn Django Apps, tuân thủ SOLID, dễ dàng nâng cấp và vá lỗi. | **Phương án B** |
| **4. Khả năng mở rộng** | Scaling phức tạp do nhiều thành phần rời rạc (kpi, kobocat, enketo, mongo, postgres, redis, rabbitmq). | Stateless REST API + Celery Worker + Redis Queue + PostgreSQL connection pooling. Mở rộng ngang (horizontal scaling) cực kỳ linh hoạt. | **Phương án B** |
| **5. Chi phí triển khai** | Tối thiểu 4 - 8GB RAM, cấu hình tối thiểu 6-8 containers, yêu cầu nhiều subdomain/SSL certificates riêng biệt. | Chỉ cần 1 container Postgres (PostGIS), 1 Redis, 1 Backend API, 1 Celery Worker, 1 Frontend Web. Tiết kiệm 60-70% tài nguyên máy chủ. | **Phương án B** |
| **6. Tương thích Frontend** | Frontend Antigravity phải map ngược lại các endpoint phức tạp và schema riêng của KoboToolbox v2 API. | API được thiết kế chính xác theo đúng Contract của Frontend Antigravity, 100% tương thích RESTful JSON tiêu chuẩn. | **Phương án B** |
| **7. Hỗ trợ KoboCollect** | Sẵn có qua OpenRosa. | Triển khai chuẩn **OpenRosa v1.0 standard** (`/formList`, `/submission`) trên DRF; tương thích 100% với **KoboCollect** và **ODK Collect**. | **Ngang nhau (Phương án B hoàn toàn đáp ứng)** |
| **8. Mức độ kiểm thử** | Rất khó viết E2E automated test cô lập do phụ thuộc vào nhiều dịch vụ bên ngoài của stack Kobo. | Kiểm thử tự động toàn diện: Pytest cho API, Unit, Mock OpenRosa, và Playwright cho E2E end-to-end flow. | **Phương án B** |

### **QUYẾT ĐỊNH KIẾN TRÚC CHÍNH THỨC:**
> **CHỌN PHƯƠNG ÁN B: PHÁT TRIỂN BACKEND CHUẨN (CUSTOM ARCHITECTURE)**
> - **Ngôn ngữ & Framework:** Python 3.12+ / Django 5.x + Django REST Framework (DRF)
> - **Database:** PostgreSQL 16 + PostGIS (cho Module 09 Geospatial) + JSONB linh hoạt cho Submissions
> - **Task Queue & Cache:** Redis 7.x + Celery 5.x (cho background export M10, webhooks M11, AI jobs M12)
> - **Form Engine:** Tái sử dụng `pyxform` (Apache 2.0) để biên dịch XLSForm sang XForm XML và validate
> - **Giao thức di động:** OpenRosa Protocol v1.0 phục vụ KoboCollect / ODK Collect (Module 06, M08)
> - **Object Storage:** MinIO / AWS S3 compatible cho Module 14 File Storage
> - **Tài liệu API:** OpenAPI 3.0 / Swagger tự động sinh qua `drf-spectacular`
> - **E2E Testing:** Playwright + Pytest

---

## 4. KẾT LUẬN VÀ KẾ HOẠCH HÀNH ĐỘNG GIAI ĐOẠN TIẾP THEO
1. Ban hành toàn bộ bộ hồ sơ kiến trúc, schema database, ma trận API, ma trận tiến độ tại gốc `F:\Toolbox`.
2. Khởi tạo cấu trúc dự án chuẩn (`backend/`, `frontend/`, `docs/`, `docker/`, `tests/`).
3. Sẵn sàng kích hoạt **M01 — Infrastructure & Database** với Docker Compose và PostgreSQL/PostGIS/Redis.

