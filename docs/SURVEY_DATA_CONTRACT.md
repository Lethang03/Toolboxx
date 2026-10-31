# MUNASHI TOOLBOX — SURVEY DATA CONTRACT SPECIFICATION

> **Hợp đồng Dữ liệu Nộp Phiếu Khảo sát (Submission Payload Contract)**  
> **Tương thích chuẩn:** KoboToolbox REST API v2 (`POST /api/v2/assets/{asset_uid}/data/`) & OpenRosa 1.0  
> **Phiên bản:** 1.0.0  

---

## 1. CẤU TRÚC SUBMISSION ENVELOPE CHUẨN

Mọi phiếu khảo sát nộp từ Munashi Toolbox (cả từ giao diện web `/forms/:id/fill` lẫn KoboCollect sync) đều tuân theo cấu trúc JSON chuẩn hóa sau:

```json
{
  "_id": 10425,
  "_uuid": "d4a5b6c7-8e9f-4a1b-9c2d-fwghl7mefem",
  "__version__": "v1.5.0",
  "_submission_time": "2026-10-31T18:01:05.120Z",
  "_submitted_by": "surveyor_gialai",
  "_status": "submitted_via_web",
  "_validation_status": {
    "uid": "validation_status",
    "by_whom": null,
    "color": "#f59e0b",
    "label": "Chờ xác thực",
    "timestamp": null
  },
  "_geolocation": [13.9833, 108.0000],
  "_attachments": [
    {
      "id": "att-photo-01",
      "name": "household_photo.jpg",
      "mimetype": "image/jpeg",
      "size": 2451000,
      "download_url": "/api/v2/assets/proj-1/data/10425/attachments/att-photo-01/"
    },
    {
      "id": "att-audio-01",
      "name": "ghi_am_1730372400.mp3",
      "mimetype": "audio/mpeg",
      "size": 512000,
      "download_url": "/api/v2/assets/proj-1/data/10425/attachments/att-audio-01/"
    }
  ],
  "_tags": ["web_collection", "field_verified"],
  "_notes": [],
  "formhub/uuid": "d4a5b6c7-8e9f-4a1b-9c2d-fwghl7mefem",
  "start": "2026-10-31T17:55:00.000Z",
  "end": "2026-10-31T18:01:05.000Z",

  "household_head": "Ksor H’Lâm",
  "head_gender": "female",
  "head_age": 38,
  "phone_number": "0987654321",
  "gps_location": "13.983300 108.000000 750.0 5.0",
  "has_farming": "yes",
  "farming_area": 2500.5,
  "crops_cultivated": "coffee pepper",
  "has_irrigation": "yes",
  "water_source_main": "well",
  "household_photo": "household_photo.jpg",
  "interview_audio": "ghi_am_1730372400.mp3",
  "consent_ack": true
}
```

---

## 2. QUY ƯỚC ĐẶC TẢ TỪNG TRƯỜNG DỮ LIỆU

### 2.1. Các Trường Hệ thống (System Metadata — Prefix `_`)
- `_uuid` (string, UUIDv4): Mã định danh duy nhất của phiếu. Dùng để chống trùng lặp dữ liệu (idempotency key) khi thiết bị di động sync lại nhiều lần.
- `__version__` (string): Mã phiên bản của FormSchema tại thời điểm điều tra viên nộp bài.
- `_submission_time` (string, ISO 8601 UTC): Thời gian máy chủ nhận phiếu.
- `_geolocation` (array `[lat, lng]`): Tọa độ địa lý vĩ độ - kinh độ để vẽ điểm tự động trên bản đồ Leaflet / Mapbox.
- `_validation_status` (object): Trạng thái nghiệm thu dữ liệu theo chuẩn Kobo (`submitted`, `approved`, `rejected`, `on_hold`).
- `_attachments` (array): Danh sách tệp đính kèm đa phương tiện.

### 2.2. Trường Tọa độ `geopoint`
Trong định dạng XForm/Kobo, giá trị câu hỏi tọa độ được lưu dưới dạng chuỗi 4 phần tử phân cách bằng dấu cách:
`"latitude longitude altitude accuracy"`
Ví dụ: `"13.983300 108.000000 750.0 5.0"`
Ngoài ra, để tương thích với các thư viện bản đồ frontend hiện đại, Munashi Toolbox đồng thời cung cấp mảng `_geolocation: [13.9833, 108.0]`.

### 2.3. Trường Chọn Nhiều `select_multiple`
- Trong lưu trữ API của Kobo, các lựa chọn của `select_multiple` được lưu trữ dưới dạng chuỗi các `name` nối với nhau bằng dấu cách:
  Ví dụ: `"coffee pepper"`
- Trong JSON State nội bộ của frontend: được lưu dưới dạng mảng JavaScript `["coffee", "pepper"]` để tối ưu cho việc render checkbox và các hàm lọc. Frontend tự động chuyển đổi hai chiều khi giao tiếp qua adapter.

### 2.4. Cấu trúc Nhóm Lặp `begin_repeat`
Khi một biểu mẫu chứa nhóm lặp (như `tree_samples` trong Form C):
- Tên nhóm lặp trở thành một khóa trong JSON.
- Giá trị là một mảng gồm các đối tượng đại diện cho từng lần lặp:

```json
{
  "plot_code": "PLOT-GL-04",
  "canopy_cover": 60,
  "estimated_biomass": 111,
  "tree_samples": [
    {
      "tree_name": "Cây Sao Đen #01 (D=45cm)",
      "tree_height": 22.5,
      "tree_health": "good"
    },
    {
      "tree_name": "Cây Dầu Rái #02 (D=60cm)",
      "tree_height": 28.0,
      "tree_health": "good"
    }
  ],
  "ranger_ack": true
}
```

---

## 3. MAPPING ENDPOINTS VỚI BACKEND

| Hành động | Endpoint Munashi Frontend Adapter | Endpoint KoboToolbox v2 tương ứng | Phương thức | Headers |
| :--- | :--- | :--- | :---: | :--- |
| **Lấy Schema Biểu mẫu** | `MockStore.getFormSchema(id)` | `/api/v2/assets/{asset_uid}/` | `GET` | `Authorization: Bearer <token>` |
| **Nộp Phiếu Khảo sát** | `MockStore.saveSubmissions(...)` | `/api/v2/assets/{asset_uid}/data/` | `POST` | `Content-Type: application/json` |
| **Tải Tệp Đính kèm** | `File API Blob handler` | `/api/v2/assets/{asset_uid}/data/{sub_id}/attachments/` | `POST` | `multipart/form-data` |
| **Xác thực Phiếu (Review)** | `MockStore.saveSubmissions(...)` | `/api/v2/assets/{asset_uid}/data/{sub_id}/validation_status/` | `PATCH` | `Content-Type: application/json` |

