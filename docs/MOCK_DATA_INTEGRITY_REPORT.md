# MUNASHI TOOLBOX — MOCK DATA INTEGRITY & ADAPTER REPORT

**Ngày thẩm định:** 31/10/2026  
**Chuyên gia thẩm định:** Senior Database Architect & API Engineer  
**Tệp mã nguồn:** `frontend/src/services/mock/index.ts` & `frontend/src/services/mock/mockData.ts`

---

## 1. MÔ HÌNH DỮ LIỆU MÔ PHỎNG (MOCK STORE ARCHITECTURE)

Munashi Toolbox áp dụng mô hình thiết kế **Adapter Pattern** kết hợp với **Repository Pattern**:
- Mọi tương tác dữ liệu trong frontend đều đi qua các interface service chuẩn (`IAuthService`, `IOrgService`, `IProjectService`, `IFormService`, `ISubmissionService`, `IReportService`, `IWebhookService`, `IAiService`, `IAuditService`, `IAdminService`, `ILibraryService`, `IAttachmentService`, `IMapService`).
- Khi phát triển frontend, tầng Mock Service Adapter đọc/ghi trực tiếp vào `MockStore`.
- `MockStore` lưu trữ dữ liệu an toàn trong `localStorage` với tiền tố duy nhất:
  ```ts
  const STORAGE_PREFIX = 'munashi_toolbox_';
  ```

---

## 2. TOÀN BỘ CÁC TẬP DỮ LIỆU ĐƯỢC QUẢN TRỊ

| Khóa LocalStorage | Kiểu Dữ liệu | Số lượng bản ghi mẫu ban đầu | Mô tả chi tiết |
|:---|:---|:---:|:---|
| `munashi_toolbox_users` | `User[]` | 3 tài khoản | Admin, Điều tra viên Gia Lai, Chuyên viên phân tích |
| `munashi_toolbox_organizations` | `Organization[]` | 2 tổ chức | Viện Nghiên cứu Đa dạng Sinh học, Trung tâm Lâm nghiệp |
| `munashi_toolbox_projects` | `Project[]` | 4 dự án | Khảo sát Nông lâm nghiệp Tây Nguyên, Điều tra Sinh kế, v.v. |
| `munashi_toolbox_form_schemas` | `Record<string, FormSchema>` | 3 biểu mẫu | Biểu mẫu 18+ câu hỏi, Khảo sát doanh nghiệp, Lâm nghiệp |
| `munashi_toolbox_submissions` | `Submission[]` | 9+ phiếu khảo sát | Dữ liệu điều tra thực địa có tọa độ GPS, ảnh và âm thanh |
| `munashi_toolbox_library_blocks` | `LibraryQuestionBlock[]` | 3 khối chuẩn | Khối GPS, Khối Nhân khẩu học, Khối Đánh giá sinh kế |
| `munashi_toolbox_library_templates`| `LibraryTemplate[]` | 4 mẫu chuẩn | WASH, Sức khỏe cộng đồng, Nông nghiệp, Giáo dục |
| `munashi_toolbox_data_attachments` | `DynamicDataAttachment[]` | 2 tệp CSV | Danh mục địa danh hành chính (Tỉnh, Huyện, Xã) |
| `munashi_toolbox_webhooks` | `WebhookConfig[]` | 2 cấu hình | Cổng tích hợp Bộ Y tế, MARD Sync Endpoint |
| `munashi_toolbox_webhook_deliveries`| `WebhookDelivery[]` | 3 lượt gửi | Lịch sử gói tin HTTP POST kèm status code và response |
| `munashi_toolbox_ai_jobs` | `AiProcessingJob[]` | 2 tác vụ | Phiên âm giọng nói Whisper STT & Bản dịch tiếng Anh |
| `munashi_toolbox_audit_logs` | `AuditLog[]` | 6 sự kiện | Nhật ký kiểm toán LOGIN, DEPLOY, VALIDATE, EDIT, EXPORT, PERM |
| `munashi_toolbox_system_metrics` | `SystemMetrics` | 1 đối tượng | Chỉ số CPU, RAM, Disk, Celery Workers, Trạng thái DB/Redis |
| `munashi_toolbox_api_tokens` | `ApiToken[]` | 2 khóa | KoboCollect Mobile Sync Token, PowerBI Connector |

---

## 3. TOÀN VẸN QUAN HỆ DỮ LIỆU (RELATIONAL INTEGRITY)

1. **Khóa ngoại hợp lệ (Valid Foreign Keys):**
   - Mọi `submission.projectId` đều trỏ chính xác về `projects.id`.
   - Mọi `project.orgId` đều trỏ chính xác về `organizations.id`.
   - Mọi `auditLog.userId` đều liên kết với `users.id`.
2. **Cơ chế Backfill tự động:**
   - Khi `MockStore` phát hiện số lượng bản ghi lưu trong `localStorage` ít hơn bộ dữ liệu mặc định mới cập nhật, cơ chế đối chiếu Set sẽ tự động bổ sung các bản ghi mới mà không ghi đè mất mát dữ liệu do người dùng tạo trong phiên làm việc.
3. **Mô phỏng độ trễ mạng thực tế (Network Latency Simulation):**
   - Mọi hàm trong Mock Service đều gọi `await delay(100-300ms)` để mô phỏng chính xác độ trễ mạng HTTP REST API, đảm bảo giao diện hiển thị trạng thái loading spinner và disabled button đúng như môi trường sản xuất.

