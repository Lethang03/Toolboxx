# DATABASE SCHEMA SPECIFICATION & ERD — MUNASHI TOOLBOX

**Phiên bản:** 1.0.0  
**Hệ quản trị CSDL:** PostgreSQL 16 + PostGIS Extension  
**Trạng thái:** APPROVED / BASELINED  

---

## 1. SƠ ĐỒ THỰC THỂ QUAN HỆ (ENTITY RELATIONSHIP DIAGRAM)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ API_TOKENS : generates
    USERS ||--o{ ORGANIZATION_MEMBERSHIPS : belongs_to
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : includes
    ORGANIZATIONS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECTS : creates
    PROJECTS ||--o{ PROJECT_COLLABORATORS : shares_with
    USERS ||--o{ PROJECT_COLLABORATORS : granted_to

    PROJECTS ||--o{ FORM_ASSETS : contains
    FORM_ASSETS ||--o{ FORM_VERSIONS : tracks
    FORM_VERSIONS ||--o{ SUBMISSIONS : receives
    SUBMISSIONS ||--o{ SUBMISSION_ATTACHMENTS : includes
    SUBMISSIONS ||--o{ SUBMISSION_VALIDATIONS : logs_status

    PROJECTS ||--o{ EXPORT_JOBS : triggers
    PROJECTS ||--o{ WEBHOOKS : configures
    WEBHOOKS ||--o{ WEBHOOK_DELIVERIES : logs

    SUBMISSIONS ||--o{ AI_PROCESSING_JOBS : processes
    USERS ||--o{ AUDIT_LOGS : performs

    USERS {
        uuid id PK
        varchar email UK
        varchar username UK
        varchar password_hash
        varchar full_name
        varchar role
        boolean is_active
        boolean is_verified
        boolean mfa_enabled
        varchar mfa_secret
        timestamp last_login
        timestamp created_at
        timestamp updated_at
    }

    ORGANIZATIONS {
        uuid id PK
        varchar name
        varchar slug UK
        text description
        uuid owner_id FK
        jsonb settings
        timestamp created_at
        timestamp updated_at
    }

    ORGANIZATION_MEMBERSHIPS {
        uuid id PK
        uuid organization_id FK
        uuid user_id FK
        varchar role
        jsonb custom_permissions
        timestamp created_at
    }

    PROJECTS {
        uuid id PK
        uuid organization_id FK
        uuid created_by FK
        varchar title
        varchar slug
        text description
        varchar status
        varchar sector
        varchar country
        boolean is_archived
        boolean is_public
        jsonb settings
        timestamp created_at
        timestamp updated_at
    }

    FORM_ASSETS {
        uuid id PK
        uuid project_id FK
        varchar title
        varchar uid UK
        varchar asset_type
        varchar deployment_status
        uuid active_version_id
        jsonb schema_json
        timestamp created_at
        timestamp updated_at
    }

    FORM_VERSIONS {
        uuid id PK
        uuid form_asset_id FK
        varchar version_tag
        text xform_xml
        varchar md5_hash
        jsonb schema_snapshot
        boolean is_active
        timestamp created_at
    }

    SUBMISSIONS {
        uuid id PK
        uuid project_id FK
        uuid form_asset_id FK
        uuid form_version_id FK
        varchar submission_uuid UK
        uuid submitted_by FK
        varchar device_id
        jsonb payload
        geometry geom
        varchar validation_status
        timestamp submission_time
        timestamp created_at
        timestamp updated_at
    }

    SUBMISSION_ATTACHMENTS {
        uuid id PK
        uuid submission_id FK
        varchar file_name
        varchar file_type
        varchar mime_type
        bigint file_size
        varchar storage_key
        varchar sha256_hash
        timestamp created_at
    }

    EXPORT_JOBS {
        uuid id PK
        uuid project_id FK
        uuid requested_by FK
        varchar export_type
        varchar status
        jsonb settings
        varchar output_file_path
        integer total_records
        text error_message
        timestamp started_at
        timestamp completed_at
    }

    WEBHOOKS {
        uuid id PK
        uuid project_id FK
        varchar name
        varchar target_url
        varchar secret_token
        boolean is_active
        varchar[] events
        integer max_retries
        timestamp created_at
    }

    WEBHOOK_DELIVERIES {
        uuid id PK
        uuid webhook_id FK
        uuid submission_id FK
        varchar event_type
        integer response_code
        text response_body
        integer attempt_number
        varchar status
        timestamp delivered_at
    }

    AI_PROCESSING_JOBS {
        uuid id PK
        uuid submission_id FK
        uuid attachment_id FK
        varchar task_type
        varchar status
        jsonb input_metadata
        jsonb result_data
        text error_message
        timestamp started_at
        timestamp completed_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar resource_type
        varchar resource_id
        varchar ip_address
        varchar user_agent
        jsonb changes_diff
        timestamp timestamp
    }
```

---

## 2. ĐẶC TẢ CHI TIẾT BẢNG & RÀNG BUỘC (TABLES & CONSTRAINTS)

### 2.1. Bảng `SUBMISSIONS` (Cốt lõi thu thập dữ liệu)
- **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
- **Unique Constraint:** `CONSTRAINT uq_submission_uuid UNIQUE (submission_uuid)`
- **Foreign Keys:**
  - `project_id REFERENCES projects(id) ON DELETE CASCADE`
  - `form_asset_id REFERENCES form_assets(id) ON DELETE CASCADE`
  - `form_version_id REFERENCES form_versions(id) ON DELETE RESTRICT`
  - `submitted_by REFERENCES users(id) ON DELETE SET NULL`
- **Dynamic Payload:** `payload JSONB NOT NULL` (Chứa toàn bộ câu trả lời dạng JSON phân cấp, hỗ trợ nested repeat groups).
- **Spatial Geometry:** `geom geometry(Point, 4326)` (Hệ quy chiếu WGS 84, lưu trữ vị trí GPS của cuộc khảo sát).
- **Validation Status:** `validation_status VARCHAR(20) DEFAULT 'submitted'` (Các giá trị: `submitted`, `approved`, `rejected`, `flagged`).
- **Indexes:**
  - `CREATE INDEX idx_sub_project_time ON submissions(project_id, submission_time DESC);`
  - `CREATE INDEX idx_sub_payload_gin ON submissions USING GIN (payload jsonb_path_ops);`
  - `CREATE INDEX idx_sub_geom_gist ON submissions USING GIST (geom);`

### 2.2. Bảng `FORM_VERSIONS` (Quản lý phiên bản biểu mẫu & XForm)
- **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
- **Foreign Key:** `form_asset_id REFERENCES form_assets(id) ON DELETE CASCADE`
- **XForm Definition:** `xform_xml TEXT NOT NULL` (Mã XML theo chuẩn W3C XForm / ODK OpenRosa sinh bởi `pyxform`).
- **MD5 Hash:** `md5_hash VARCHAR(32) NOT NULL` (Dùng để kiểm tra tính toàn vẹn khi KoboCollect đồng bộ qua `/formList`).
- **Unique Constraint:** `CONSTRAINT uq_form_version_tag UNIQUE (form_asset_id, version_tag)`

### 2.3. Bảng `WEBHOOKS` & `WEBHOOK_DELIVERIES` (Bảo vệ tích hợp)
- `target_url VARCHAR(2048) NOT NULL`
- `secret_token VARCHAR(256) NOT NULL` (Dùng để sinh chữ ký `X-Munashi-Signature: sha256=...`).
- Ràng buộc SSRF: Kiểm tra địa chỉ mạng trước khi thực hiện request, từ chối lưu hoặc phát sinh request tới IP private hoặc loopback.

---

## 3. CHIẾN LƯỢC SEED DỮ LIỆU KIỂM THỬ (SEEDING STRATEGY)

Để phục vụ môi trường Development và Automated Testing, hệ thống cung cấp lệnh CLI:
`python manage.py seed_munashi_test_data`
- Tạo 3 tổ chức chuẩn: `NGO Green Earth`, `Research Institute`, `Health Survey Unit`.
- Tạo 5 tài khoản thử nghiệm theo các role: `superadmin@munashi.org`, `org_owner@munashi.org`, `project_manager@munashi.org`, `collector@munashi.org`, `viewer@munashi.org`.
- Tạo 1 biểu mẫu khảo sát hộ dân đầy đủ 20 loại câu hỏi: text, integer, decimal, select_one, select_multiple, geopoint, image, audio, date, time, barcode, calculate, repeat group, skip logic.
- Tạo 100 bản ghi submission mẫu kèm dữ liệu GPS thực tế tại Việt Nam để kiểm thử bản đồ và báo cáo.

