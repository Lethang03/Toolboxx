# MOCK TO API MIGRATION AUDIT — MUNASHI TOOLBOX

**Mã tài liệu:** AUDIT-MIGRATION-001  
**Mục tiêu:** Thẩm định tính sẵn sàng và tính khả thi của kiến trúc Service Adapter Pattern trước khi Codex bắt tay vào viết Backend Django REST Framework.  
**Ngày thực hiện:** 31/10/2026  

---

## 1. NGUYÊN TẮC BẢO ĐẢM TÁCH RỜI (DECOUPLING PRINCIPLES)

1. **Zero Component-Level LocalStorage Calls:** Tuyệt đối không có bất kỳ component UI nào (như `FormBuilderTab`, `DataSubmissionsTab`, `DashboardPage`) gọi trực tiếp `localStorage.getItem` hoặc `localStorage.setItem`. Tất cả các thao tác dữ liệu đều thông qua các phương thức của Service Interface.
2. **Mock Data Isolation:** Toàn bộ dữ liệu mô phỏng được lưu trữ tập trung tại `src/services/mock/mockData.ts`. Các component giao diện chỉ nhận dữ liệu thông qua Promises bất đồng bộ trả về từ `src/services/index.ts`.
3. **Explicit TypeScript Contracts:** File `src/services/types.ts` định nghĩa chặt chẽ 10 service interfaces (`IAuthService`, `IProjectService`, `IFormService`, `ISubmissionService`, `IReportService`, `IWebhookService`, `IAiService`, `IAuditService`, `IAdminService`, `IOrgService`).
4. **Adapter Swapping via Single Line Re-export:**
   - Trong giai đoạn Frontend M01: `src/services/index.ts` xuất `export * from './mock';`.
   - Trong giai đoạn Backend M02: Codex tạo `src/services/api/` (sử dụng Axios/Fetch kết nối Django) và chỉ cần sửa `src/services/index.ts` thành `export * from './api';`.

---

## 2. BẢNG KIỂM TOÁN TỪNG SERVICE INTERFACE VÀ API CONTRACT TƯƠNG ỨNG

| Service Interface | Hàm Dịch vụ (Method) | Mock Adapter Hiện tại | API Endpoint Tương ứng của Django DRF | Cấu trúc Dữ liệu Trả về (Payload Contract) |
|---|---|---|---|---|
| **IAuthService** | `login(email, pass)` | Trả về User + Mock JWT | `POST /api/v2/auth/token/` | `{ user: User, access: string, refresh: string }` |
| | `verifyMfa(code)` | Kiểm tra 6 chữ số | `POST /api/v2/auth/mfa/verify/` | `{ valid: boolean, backupCodesLeft: number }` |
| | `createApiToken(name)` | Tạo prefix ngẫu nhiên | `POST /api/v2/auth/api-tokens/` | `{ id: string, name: string, token: string }` |
| **IProjectService** | `getProjects(orgId, q, status)` | Lọc từ `MockStore` | `GET /api/v2/projects/?org={id}&q={q}` | `Project[]` |
| | `createProject(title, desc...)` | Thêm vào `MockStore` | `POST /api/v2/projects/` | `Project` |
| | `cloneProject(id, newTitle)` | Sao chép dự án & schema | `POST /api/v2/projects/{id}/clone/` | `Project` |
| **IFormService** | `getSchema(projectId)` | Lấy FormSchema từ Store | `GET /api/v2/forms/{id}/schema/` | `FormSchema` |
| | `saveSchema(projectId, schema)` | Cập nhật câu hỏi JSON | `PUT /api/v2/forms/{id}/schema/` | `FormSchema` |
| | `deployForm(projectId, version)` | Tăng tag phiên bản | `POST /api/v2/forms/{id}/deploy/` | `FormSchema` (compiled XML) |
| | `validateSchema(schema)` | Kiểm tra trùng lặp name | `POST /api/v2/forms/validate/` | `{ valid: boolean, errors: string[] }` |
| **ISubmissionService**| `getSubmissions(projId, filter)` | Lọc & sắp xếp Store | `GET /api/v2/projects/{id}/submissions/`| `Submission[]` (hỗ trợ pagination) |
| | `createSubmission(projId, ans)` | Sinh UUID & lưu answers | `POST /api/v2/submissions/` | `Submission` |
| | `updateValidationStatus(id, s)` | Đổi status sang approved | `POST /api/v2/submissions/{id}/validate/`| `Submission` |
| | `bulkUpdateStatus(ids, status)` | Cập nhật mảng IDs | `POST /api/v2/submissions/bulk-validate/`| `{ updatedCount: number }` |
| **IReportService** | `getProjectStats(projectId)` | Tính toán thống kê Store | `GET /api/v2/projects/{id}/stats/` | `ProjectReportStats` |
| **IWebhookService** | `createWebhook(projId, url...)` | Thêm webhook vào Store | `POST /api/v2/projects/{id}/webhooks/` | `WebhookConfig` |
| | `testWebhook(whId)` | Mô phỏng HTTP 200 | `POST /api/v2/webhooks/{id}/test/` | `WebhookDelivery` |
| **IAiService** | `getTranscriptionJobs(projId)` | Lấy bản ghi âm mẫu | `GET /api/v2/projects/{id}/ai-jobs/` | `AiProcessingJob[]` |
| **IAuditService** | `getAuditLogs()` | Đọc timeline hoạt động | `GET /api/v2/audit/` | `AuditLog[]` |
| **IAdminService** | `getSystemMetrics()` | Trả về CPU/RAM/Storage | `GET /api/v2/admin/metrics/` | `SystemMetrics` |
| **IOrgService** | `getOrganizations()` | Đọc danh sách Orgs | `GET /api/v2/orgs/` | `Organization[]` |

---

## 3. QUY TRÌNH CODEX THAY THẾ SERVICE ADAPTER KHÔNG GÂY LỖI (MIGRATION PLAYBOOK)

1. **Bước 1: Tạo thư mục `src/services/api/`**
   - Cài đặt thư viện HTTP: `npm install axios`
   - Tạo file cấu hình `src/services/api/client.ts` chứa Axios instance với Interceptors tự động đính kèm `Authorization: Bearer <token>` và xử lý lỗi HTTP 401 (chuyển hướng `/login`).
2. **Bước 2: Viết các API Service Classes tuân thủ `src/services/types.ts`**
   - Viết `authApiService` kế thừa `IAuthService`.
   - Viết `projectApiService` kế thừa `IProjectService`.
   - Viết `formApiService` kế thừa `IFormService`.
   - Viết `submissionApiService` kế thừa `ISubmissionService`.
3. **Bước 3: Chuyển đổi công tắc tại `src/services/index.ts`**
   ```typescript
   // Thay vì: export * from './mock';
   export * from './api';
   ```
4. **Bước 4: Chạy lại bộ kiểm thử tự động `tests/comprehensive_audit_test.mjs`**
   - Bộ kiểm thử Playwright sẽ chạy trực tiếp trên backend thật mà không cần thay đổi bất kỳ dòng mã kiểm thử nào!

---

## 4. KẾT LUẬN KIỂM TOÁN KIẾN TRÚC

Kiến trúc phân tầng của Munashi Toolbox **đạt điểm tối đa về tính tách rời (Separation of Concerns)**. Việc thay thế mock data bằng Django REST API được chứng minh là khả thi 100% mà không gây xáo trộn bất kỳ component JSX nào trên giao diện.

