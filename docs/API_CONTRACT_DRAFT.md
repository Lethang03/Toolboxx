# API CONTRACT DRAFT SPECIFICATION — MUNASHI TOOLBOX

**Mục tiêu:** Hợp đồng giao tiếp dữ liệu chuẩn giữa Frontend và Backend.  

---

## 1. TIÊU CHUẨN ĐỊNH DẠNG PHẢN HỒI (STANDARD RESPONSE ENVELOPE)

Mọi API response từ backend Munashi Toolbox đều tuân theo cấu trúc JSON chuẩn:

### 1.1. Phản hồi thành công (Success Response):
```json
{
  "success": true,
  "code": 200,
  "message": "Operation completed successfully.",
  "data": { ... },
  "meta": {
    "page": 1,
    "page_size": 20,
    "total_records": 142,
    "total_pages": 8
  }
}
```

### 1.2. Phản hồi lỗi (Error Response):
```json
{
  "success": false,
  "code": 400,
  "error_code": "VALIDATION_FAILED",
  "message": "The request payload failed validation.",
  "details": {
    "age": ["Age must be between 18 and 120."],
    "email": ["A user with this email already exists."]
  }
}
```

---

## 2. CÁC CONTRACT TIÊU BIỂU THEO PHÂN HỆ

### 2.1. Đăng nhập (`POST /api/v1/auth/login/`)
- **Request:**
  ```json
  {
    "username_or_email": "admin@munashi.org",
    "password": "StrongPassword123!"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "access_token": "eyJhbGciOi...",
      "refresh_token": "eyJhbGciOi...",
      "user": {
        "id": "u-42a1b2c3",
        "email": "admin@munashi.org",
        "full_name": "Admin Munashi",
        "role": "admin"
      }
    }
  }
  ```

### 2.2. Nhận Submission (`POST /api/v1/forms/{id}/submissions/`)
- **Headers:** `Content-Type: application/json` hoặc `multipart/form-data`
- **Request Body:** Tham chiếu theo `docs/DATA_MODELS.md`
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "code": 201,
    "message": "Submission received and stored successfully.",
    "data": {
      "id": "sub-998877",
      "submission_uuid": "d4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c8d",
      "status": "submitted",
      "received_at": "2026-10-31T15:30:00Z"
    }
  }
  ```

### 2.3. OpenRosa Danh sách Form (`GET /openrosa/formList`)
- **Response Header:** `X-OpenRosa-Version: 1.0`, `Content-Type: text/xml; charset=utf-8`
- **Response Body:**
  ```xml
  <?xml version="1.0" encoding="UTF-8"?>
  <xforms xmlns="http://openrosa.org/xforms/xformsList">
    <xform>
      <formID>munashi_survey_01</formID>
      <name>Khảo sát Nông nghiệp &amp; Dân sinh 2026</name>
      <version>v1.0.0</version>
      <hash>md5:9e107d9d372bb6826bd81d3542a419d6</hash>
      <descriptionText>Biểu mẫu khảo sát thông tin hộ dân 2026</descriptionText>
      <downloadUrl>http://localhost:8000/openrosa/forms/munashi_survey_01/form.xml</downloadUrl>
    </xform>
  </xforms>
  ```

