# MUNASHI TOOLBOX — SURVEY BACKEND READINESS & INTEGRATION GUIDE

> **Tài liệu Bàn giao Kỹ thuật Dành cho Đội ngũ Backend / Codex**  
> **Chủ đề:** Hướng dẫn Kết nối Backend Thực tế với Universal Survey Engine  
> **Trạng thái Frontend:** 100% Hoàn thiện & Đã Kiểm toán Tương thích  

---

## 1. NGUYÊN TẮC BÀN GIAO "ZERO UI TOUCH"

Frontend Munashi Toolbox đã hoàn thành toàn bộ:
1. Giao diện người dùng điều tra thực địa cao cấp (Premium Survey UI).
2. Universal Survey Engine hỗ trợ 20 loại câu hỏi XLSForm.
3. Bộ đánh giá biểu thức logic XPath, ràng buộc constraint, choice filtering và repeat groups.
4. Màn hình rà soát (Review Screen) và màn hình nộp thành công (Success Screen).

> [!IMPORTANT]
> **Kỹ sư Backend / Codex KHÔNG CẦN CHỈNH SỬA BẤT KỲ FILE GIAO DIỆN NÀO TRONG THƯ MỤC `src/components/survey/` HOẶC `src/pages/PublicSurveyPage.tsx`.**  
> Việc kết nối với Backend Django / REST API thực tế chỉ diễn ra bằng cách chuyển đổi cờ môi trường hoặc thay thế các hàm trong Service Adapters tại `src/services/`.

---

## 2. KIẾN TRÚC TẦNG SERVICE ADAPTER

Tất cả các cuộc gọi dữ liệu của Survey Engine đều đi qua **MockStore** và các Service Adapters:

```
[UI Components: PublicSurveyPage / SurveyReviewScreen]
                           │
                           ▼
              ┌────────────────────────┐
              │  Survey Service Layer  │
              └────────────────────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
 ┌─────────────────────────┐ ┌─────────────────────────┐
 │ Mock Service Adapter    │ │ Real REST API Adapter   │
 │ (LocalStorage / In-Mem) │ │ (Axios / Fetch to Django)│
 └─────────────────────────┘ └─────────────────────────┘
```

### Cách thức kích hoạt Backend thực tế:
1. Tạo file môi trường `frontend/.env.production` (hoặc cấu hình `vite.config.ts`):
   ```env
   VITE_USE_MOCK_API=false
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   ```
2. Trong `src/services/api/surveyService.ts`, triển khai nhánh gọi API thực tế:
   ```typescript
   export const surveyService = {
     async getFormSchema(projectId: string): Promise<FormSchema> {
       if (import.meta.env.VITE_USE_MOCK_API !== 'false') {
         return MockStore.getFormSchema(projectId);
       }
       const res = await axios.get(`/api/v1/projects/${projectId}/form-schema/`);
       return res.data;
     },

     async submitSurvey(projectId: string, payload: any): Promise<any> {
       if (import.meta.env.VITE_USE_MOCK_API !== 'false') {
         // Lưu cục bộ trong chế độ mock
         const current = MockStore.getSubmissions(projectId);
         MockStore.saveSubmissions([...current, payload]);
         return { success: true, submission_uuid: payload._uuid };
       }
       // Gửi tới Django API thực tế
       const res = await axios.post(`/api/v1/projects/${projectId}/submissions/`, payload);
       return res.data;
     }
   };
   ```

---

## 3. CÁC ENDPOINT BACKEND CẦN THIẾT LẬP (DJANGO REST FRAMEWORK)

Đội ngũ Codex cần tạo các Django Views & Serializers tương thích với hợp đồng dữ liệu tại `docs/SURVEY_DATA_CONTRACT.md`:

### 3.1. `GET /api/v1/forms/{projectId}/schema/`
- **Mục đích:** Cung cấp định nghĩa câu hỏi của biểu mẫu cho giao diện điều tra viên.
- **Serializer kỳ vọng:** `FormSchemaSerializer` trả về:
  - `id`, `title`, `version`, `defaultLanguage`, `languages`.
  - `questions`: Mảng các đối tượng câu hỏi với đầy đủ các trường `name`, `type`, `label`, `hint`, `required`, `relevant`, `constraint`, `calculation`, `choiceFilter`.
  - `choiceLists`: Danh mục các tùy chọn tương ứng.

### 3.2. `POST /api/v1/forms/{projectId}/submissions/`
- **Mục đích:** Tiếp nhận bản ghi phiếu khảo sát mới nộp.
- **Yêu cầu xử lý backend:**
  1. **Idempotency Check:** Kiểm tra `_uuid` trong bảng `SurveySubmission`. Nếu đã tồn tại, trả về `200 OK` (tránh nộp đúp khi mất mạng rồi nộp lại).
  2. **Geo Extraction:** Trích xuất `_geolocation` (`[lat, lng]`) và lưu vào trường không gian `PointField` của PostGIS (`SRID=4326`).
  3. **JSONB Storage:** Lưu trữ toàn bộ payload trả lời câu hỏi vào trường `data = models.JSONField()`.
  4. **Audit Log:** Ghi log tự động hành động `SUBMIT_FORM` vào bảng `AuditLog`.
  5. **Webhook Dispatch:** Kích hoạt background task (Celery) để đẩy dữ liệu tới các webhook đã cấu hình cho project.

### 3.3. `POST /api/v1/submissions/{submissionId}/attachments/`
- **Mục đích:** Nhận các tệp tải lên (ảnh, bản ghi âm mp3, video clip).
- **Yêu cầu:** Lưu trữ trên S3 / MinIO hoặc Local Media Directory, trả về `attachment_id` và `download_url`.

---

## 4. QUY TRÌNH KIỂM THỬ XÁC NHẬN BÀN GIAO (ACCEPTANCE CRITERIA)

Sau khi Codex hoàn tất Backend, quy trình kiểm thử liên kết (Integration Testing) sẽ được thực hiện theo 4 bước:

1. **Xác minh Schema Load:** Mở `/forms/proj-1/fill`, biểu mẫu hiển thị đầy đủ câu hỏi từ PostgreSQL.
2. **Xác minh Dynamic Logic:** Thay đổi các trường điều kiện, Skip Logic và Calculation hoạt động trơn tru trên máy khách.
3. **Xác minh Nộp Phiếu:** Nhấn gửi phiếu, Backend phản hồi `201 Created` kèm UUID. Bản ghi xuất hiện trong danh sách Quản lý Dữ liệu (`/projects/proj-1/data`).
4. **Xác minh Bản đồ GIS:** Điểm khảo sát mới xuất hiện trên bản đồ Leaflet (`/projects/proj-1/map`) với tọa độ chính xác.

