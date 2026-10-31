# HANDOVER & DEVELOPMENT ROADMAP (M01 -> M02) — MUNASHI TOOLBOX

**Từ:** Principal Software Architect & QA Automation Lead  
**Đến:** Đội ngũ Kỹ sư Phát triển Backend (Codex / Senior Engineers)  
**Giai đoạn:** Nghiệm thu Hoàn thành M01 Frontend -> Chuyển giao Sẵn sàng Backend  
**Ngày:** 31/10/2026  
**Vị trí mã nguồn Frontend:** `F:\Toolbox\frontend`  

---

## 1. TỔNG KẾT NGHIỆM THU MILESTONE M01 FRONTEND

Theo yêu cầu nghiêm ngặt từ người dùng:
1. **Chưa triển khai backend:** Chưa khởi tạo Django, database hay API thực tế trong giai đoạn này.
2. **Xây dựng 100% Frontend:** Hoàn thiện toàn bộ 22 nhóm chức năng giao diện tương đương KoboToolbox, bao gồm các trang mới được bổ sung sau đợt kiểm toán toàn diện:
   - `/reset-password`: Màn hình nhập token và đặt mật khẩu mới với thanh đo độ mạnh mật khẩu.
   - `/library`: Thư viện biểu mẫu mẫu (WASH, Nông nghiệp, Y tế, Khẩn cấp) & Ngân hàng khối câu hỏi chuẩn, tạo dự án mẫu 1-click.
   - `/billing`: Quản trị định mức tài nguyên (hạn mức submissions/lưu trữ/dự án/thành viên), so sánh 3 gói cước và modal nâng cấp.
3. **Thao tác tương tác hoàn chỉnh (No Dead Screens / No Dead Buttons):**
   - Đăng nhập, đăng ký, quên mật khẩu, đặt lại mật khẩu, xác thực 2 bước (TOTP MFA), quản lý API Token.
   - Dashboard quản lý dự án, tìm kiếm, lọc theo trạng thái, modal tạo mới, modal sao chép dự án (Clone).
   - Trình thiết kế biểu mẫu (Form Builder) với 20 loại câu hỏi XLSForm, kéo-thả sắp xếp (HTML5 Drag & Drop), nhân bản câu hỏi (Clone), chuyển đổi nhãn song ngữ (VI/EN), ngăn kéo thư viện câu hỏi mẫu, biểu thức tính toán (`calculation`), bộ lọc lựa chọn con (`choiceFilter`), thẩm định cú pháp schema, phát hành phiên bản mới, xem trước (Preview).
   - Trang thu thập dữ liệu trực tuyến công khai (`/forms/:id/fill`), hỗ trợ ngoại tuyến, nhận diện GPS thực, kiểm tra tính hợp lệ dữ liệu.
   - Bảng quản lý phiếu khảo sát (Data Submissions), sắp xếp theo cột, phân trang 10 phiếu/trang, tìm kiếm, lọc trạng thái, thanh tác vụ duyệt/từ chối hàng loạt, drawer xem chi tiết câu trả lời / GPS / ảnh / âm thanh, modal sửa dữ liệu.
   - Bản đồ GIS Leaflet hiển thị điểm khảo sát thực địa tại Gia Lai.
   - Báo cáo đồ họa, biểu đồ phân tích số liệu thu thập.
   - Cấu hình xuất và tải tệp (XLSX, CSV, GeoJSON), mô phỏng tiến trình Celery.
   - Quản trị webhook, bảo vệ SSRF, gửi thử payload kiểm tra.
   - AI Studio hỗ trợ nghe lại ghi âm phỏng vấn, nhận diện giọng nói (Whisper STT), dịch sang tiếng Anh và lưu vào phiếu.
   - Quản trị tổ chức & không gian nhóm (`/organizations`).
   - Nhật ký kiểm toán hệ thống (`/audit`), modal xem JSON diff.
   - Bảng điều khiển giám sát hạ tầng máy chủ (`/admin`).
4. **Kiểm thử tự động:** Đạt 100% (36/36 kịch bản passed) trên Playwright Chromium headless engine, 48 ảnh chụp màn hình bằng chứng lưu tại `frontend/tests/screenshots/audit/` và `frontend/tests/screenshots/responsive/`.
5. **Độ tương thích thiết bị (Responsive):** Hoàn thành kiểm tra trên 5 độ phân giải (1440px Desktop, 1024px Laptop/Tablet ngang, 768px iPad đứng, 390px iPhone, 360px Android nhỏ) với drawer navigation linh hoạt trên màn hình nhỏ.
6. **Kiểm tra TypeScript:** `tsc -b && vite build` hoàn thành với 0 lỗi.

---

## 2. KIẾN TRÚC FRONTEND & NGUYÊN TẮC ADAPTER PATTERN

Frontend được thiết kế theo nguyên lý tách rời hoàn toàn giữa Tầng Trình diễn (Presentation Layer) và Tầng Dữ liệu (Data Access Layer):

```mermaid
flowchart TD
    subgraph UI_Layer ["Tầng Giao diện (Presentation Layer - Giữ nguyên 100%)"]
        Components["React Pages & Tabs\n(Dashboard, FormBuilder, Submissions, Map, Library, Billing...)"]
    end

    subgraph Service_Contracts ["Hợp đồng Dịch vụ (Service Interfaces)"]
        Contracts["src/services/types.ts\n(AuthService, ProjectService, FormService,\nSubmissionService, ReportService...)"]
    end

    subgraph Adapters ["Tầng Chuyển đổi Dịch vụ (Service Adapters)"]
        MockAdapter["src/services/mock/index.ts\n(Đang sử dụng ở M01: Mock Data + LocalStorage)"]
        ApiAdapter["src/services/api/index.ts\n(Codex sẽ triển khai ở M02: Axios -> Django REST API)"]
    end

    subgraph Backend_Target ["Mục tiêu Backend Giai đoạn Tiếp theo"]
        DjangoAPI["Django REST Framework Backend\n(PostgreSQL PostGIS + Redis + Celery)"]
    end

    Components --> Contracts
    Contracts -.-> MockAdapter
    Contracts -.->|Thay thế switch tại src/services/index.ts| ApiAdapter
    ApiAdapter --> DjangoAPI
```

### Cách thức Codex kết nối API thực tế:
1. **File `src/services/types.ts`:** Chứa toàn bộ hợp đồng TypeScript cho từng dịch vụ:
   - `AuthService` (đã hỗ trợ `forgotPassword`, `resetPassword`, `verifyMfa`, `apiTokens`)
   - `ProjectService`
   - `FormService`
   - `SubmissionService`
   - `ReportService`
   - `WebhookService`
   - `AiService`
   - `AuditService`
   - `AdminService`
   - `OrgService`
2. **File `src/services/index.ts`:** Điểm xuất (export) duy nhất mà các Component UI import:
   ```typescript
   // Hiện tại (M01 Frontend Audit & Mock):
   export * from './mock';

   // Khi Codex hoàn thành API Backend (M02):
   // export * from './api';
   ```
3. **Quy tắc vàng:** **Không sửa đổi cấu trúc JSX hoặc giao diện người dùng!** Chỉ cần cài đặt `axios` và viết các hàm gọi API tương ứng trong thư mục `src/services/api/` tuân thủ đúng định nghĩa trong `src/services/types.ts`.

---

## 3. LỘ TRÌNH TRIỂN KHAI CHO GIAI ĐOẠN TIẾP THEO (M02 BACKEND)

Khi người dùng ra chỉ thị bắt đầu triển khai Backend:
1. **Khởi tạo Backend Django:**
   - Cấu trúc thư mục tại `F:\Toolbox\backend`.
   - Cài đặt Django 5.x, `djangorestframework`, `django-cors-headers`, `drf-spectacular`, `psycopg[binary]`, `celery`, `redis`, `pyxform`.
2. **Cấu hình Hạ tầng Docker:**
   - Dựng `docker-compose.yml` gồm: PostgreSQL 16 (PostGIS), Redis 7.x, Backend API và Celery Worker.
3. **Thiết lập Cơ sở Dữ liệu & Migrations:**
   - Triển khai schema theo tài liệu `DATABASE_SCHEMA.md` đã được phê duyệt trong M00.
4. **Viết REST Endpoints & Kiểm thử:**
   - Triển khai API theo đặc tả `API_CONTRACT_DRAFT.md`.
   - Kết nối `src/services/api` trên Frontend và thực hiện kiểm thử E2E liên thông từ Frontend tới Database.

---

## 4. HỒ SƠ TÀI LIỆU KIỂM TOÁN VÀ NGHIỆM THU ĐÃ LẬP

1. `docs/FULL_FRONTEND_AUDIT.md`: Báo cáo tổng thể kiểm toán đối chiếu 22 nhóm tính năng KoboToolbox.
2. `docs/FEATURE_COVERAGE_MATRIX.md`: Ma trận độ bao phủ chi tiết 22 nhóm tính năng và trạng thái xử lý logic.
3. `docs/INTERACTION_TEST_MATRIX.md`: Bảng kết quả kiểm thử tương tác động trên toàn bộ các modal, drawer, tabs và controls.
4. `docs/FORM_BUILDER_AUDIT.md`: Báo cáo chuyên sâu về Form Builder (20 loại câu hỏi, Drag & Drop, Clone, Skip logic, Calculation, Choice Filter, Ngân hàng câu hỏi).
5. `docs/RESPONSIVE_TEST_REPORT.md`: Báo cáo kiểm thử responsive chi tiết trên 5 viewports (1440px, 1024px, 768px, 390px, 360px).
6. `docs/MOCK_TO_API_MIGRATION_AUDIT.md`: Hướng dẫn kỹ thuật và danh sách interface dành cho Codex để chuyển từ Mock sang Django REST API.
7. `docs/REMAINING_FRONTEND_WORK.md`: Đánh giá khối lượng công việc frontend còn lại (Frontend đã đạt 100%, 0 công việc tồn đọng).
8. `docs/UI_COMPLETION_MATRIX.md`: Ma trận nghiệm thu giao diện 22 nhóm tính năng có đính kèm ảnh chụp màn hình Playwright.
9. `docs/UI_TEST_REPORT.md`: Báo cáo chạy kiểm thử tự động Playwright.
10. `MODULE_PROGRESS.md`: Bảng theo dõi tiến độ tổng thể của toàn bộ dự án Munashi Toolbox.
