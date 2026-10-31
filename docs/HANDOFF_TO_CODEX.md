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
   - Trình thiết kế biểu mẫu (Form Builder) với 20 loại câu hỏi XLSForm, kéo-thả sắp xếp (HTML5 Drag & Drop), nhân bản câu hỏi (Clone), chuyển đổi nhãn song ngữ (VI/EN), ngăn kéo thư viện câu hỏi mẫu, biểu thức tính toán (`calculation`), bộ lọc lựa chọn con (`choiceFilter`), thẩm định cú pháp schema, phát hành phiên bản mới, xem trước (Preview tích hợp QuestionRenderer tương tác).
   - **Trang thu thập dữ liệu trực tuyến công khai (`/forms/:id/fill`):** Đã được thiết kế lại toàn diện theo chuẩn **MODERN FIELD SURVEY — PREMIUM ENTERPRISE FORM**, hỗ trợ chế độ Từng bước (Step-by-Step) và Xem toàn bộ (Full Form), thanh tiến độ %, thẻ Option Cards nguyên khối, thẻ GPS định vị và đo sai số, chụp ảnh camera trực tiếp, ghi âm phỏng vấn, lưu nháp tự động và khôi phục khi tải lại trang, màn hình rà soát thông tin (Review Screen), và màn hình thành công SaaS hiển thị mã UUID.
   - Bảng quản lý phiếu khảo sát (Data Submissions), sắp xếp theo cột, phân trang 10 phiếu/trang, tìm kiếm, lọc trạng thái, thanh tác vụ duyệt/từ chối hàng loạt, drawer xem chi tiết câu trả lời / GPS / ảnh / âm thanh, modal sửa dữ liệu.
   - Bản đồ GIS MapLibre GL JS vector engine: Sử dụng nguồn OpenFreeMap (Liberty style) miễn phí, không watermark, kết hợp ảnh vệ tinh Esri World Imagery độ phân giải cao và Esri Hybrid. Khắc phục triệt để lỗi chồng lấn popup (duy nhất 1 popup active), tích hợp Mobile Bottom Sheet cho thiết bị di động, tự động fitBounds theo tọa độ thực địa của dự án, và bảo toàn nút "Chỉ đường (Google Maps)" chính thức với chi phí 0 VNĐ.
   - Báo cáo đồ họa, biểu đồ phân tích số liệu thu thập.
   - Cấu hình xuất và tải tệp (XLSX, CSV, GeoJSON), mô phỏng tiến trình Celery.
   - Quản trị webhook, bảo vệ SSRF, gửi thử payload kiểm tra.
   - AI Studio hỗ trợ nghe lại ghi âm phỏng vấn, nhận diện giọng nói (Whisper STT), dịch sang tiếng Anh và lưu vào phiếu.
   - Quản trị tổ chức & không gian nhóm (`/organizations`).
   - Nhật ký kiểm toán hệ thống (`/audit`), modal xem JSON diff.
   - Bảng điều khiển giám sát hạ tầng máy chủ (`/admin`).
4. **Kiểm thử tự động:** Đạt 100% (29/29 kịch bản survey redesign passed + 36/36 kịch bản audit passed) trên Playwright Chromium headless engine, 48 ảnh chụp màn hình kiểm toán cùng 4 ảnh chụp trước/sau và 6 ảnh responsive lưu tại `frontend/tests/screenshots/`.
5. **Độ tương thích thiết bị (Responsive):** Hoàn thành kiểm tra trên 6 độ phân giải (1440px Desktop, 1024px Laptop/Tablet ngang, 768px iPad đứng, 430px iPhone Pro Max, 390px iPhone Standard, 360px Android nhỏ) với thanh điều hướng Sticky Bottom Bar linh hoạt.
6. **Kiểm tra TypeScript:** `tsc -b && vite build` hoàn thành với 0 lỗi.

---

## 2. KIẾN TRÚC FRONTEND & NGUYÊN TẮC ADAPTER PATTERN

Frontend được thiết kế theo nguyên lý tách rời hoàn toàn giữa Tầng Trình diễn (Presentation Layer) và Tầng Dữ liệu (Data Access Layer):

```mermaid
flowchart TD
    subgraph UI_Layer ["Tầng Giao diện (Presentation Layer - Giữ nguyên 100%)"]
        Components["React Pages & Tabs\n(Dashboard, FormBuilder, Submissions, Map, PublicSurvey, Library, Billing...)"]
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
   - `SubmissionService` (hỗ trợ `createSubmission(projectId, formId, answers, location)`)
   - `ReportService`
   - `WebhookService`
   - `AiService`
   - `AuditService`
   - `AdminService`
   - `OrgService`
   - `LibraryService` (Quản lý templates, blocks, collections)
   - `AttachmentService` (Quản lý dynamic linked projects & static media)
   - `MapService` (`IMapService` quản lý GIS points, bounds, metrics, Google Maps Provider)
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

### 4.1. Hồ sơ Kiểm toán Toàn diện Hệ thống
1. `docs/FULL_FRONTEND_AUDIT.md`: Báo cáo tổng thể kiểm toán đối chiếu 22 nhóm tính năng KoboToolbox.
2. `docs/FEATURE_COVERAGE_MATRIX.md`: Ma trận độ bao phủ chi tiết 22 nhóm tính năng và trạng thái xử lý logic.
3. `docs/INTERACTION_TEST_MATRIX.md`: Bảng kết quả kiểm thử tương tác động trên toàn bộ các modal, drawer, tabs và controls.
4. `docs/FORM_BUILDER_AUDIT.md`: Báo cáo chuyên sâu về Form Builder.
5. `docs/RESPONSIVE_TEST_REPORT.md`: Báo cáo kiểm thử responsive hệ thống chung.
6. `docs/MOCK_TO_API_MIGRATION_AUDIT.md`: Hướng dẫn kỹ thuật và danh sách interface dành cho Codex.
7. `docs/REMAINING_FRONTEND_WORK.md`: Đánh giá khối lượng công việc frontend còn lại.
8. `docs/UI_COMPLETION_MATRIX.md`: Ma trận nghiệm thu 22 nhóm giao diện.
9. `docs/UI_TEST_REPORT.md`: Báo cáo chạy kiểm thử tự động Playwright.
10. `MODULE_PROGRESS.md`: Bảng theo dõi tiến độ tổng thể của toàn bộ dự án Munashi Toolbox.

### 4.2. Hồ sơ Tái Thiết Kế Biểu Mẫu Khảo Sát (Modern Field Survey Redesign)
11. `docs/SURVEY_UI_REDESIGN_REPORT.md`: Báo cáo tổng thể tái thiết kế biểu mẫu phỏng vấn thực địa.
12. `docs/SURVEY_COMPONENT_INVENTORY.md`: Bảng kiểm kê chi tiết các component trong bộ survey engine.
13. `docs/SURVEY_INTERACTION_TEST.md`: Ma trận 29 kịch bản kiểm thử tự động tương tác Playwright.
14. `docs/SURVEY_RESPONSIVE_REPORT.md`: Báo cáo đo kiểm responsive trên 6 độ phân giải (360px - 1440px).
15. `docs/SURVEY_BEFORE_AFTER.md`: Báo cáo đối chiếu 10 tiêu chí trước và sau khi thiết kế lại kèm ảnh chụp màn hình.

### 4.3. Hồ sơ Bản đồ Trải nghiệm Google Maps (Google Maps Experience Redesign)
16. `docs/GOOGLE_MAPS_REDESIGN_REPORT.md`: Báo cáo tổng thể nâng cấp bản đồ GIS theo trải nghiệm Google Maps, giải quyết triệt để lỗi ocean view, kiến trúc Dual Provider và tích hợp phiếu khảo sát.
17. `docs/MAP_PROVIDER_ARCHITECTURE.md`: Đặc tả kiến trúc Dual Provider (Google Maps JavaScript API v3 & CARTO Voyager Fallback), giải thuật Spatial Clustering và kế hoạch tích hợp PostGIS.
18. `docs/MAP_FEATURE_MATRIX.md`: Ma trận đối chuẩn 20 tính năng bản đồ giữa KoboToolbox và Munashi Toolbox.
19. `docs/MAP_INTERACTION_TEST_REPORT.md`: Báo cáo kiểm thử 35/35 kịch bản tự động trên Playwright với 0 lỗi console.
20. `docs/MAP_API_CONFIGURATION.md`: Hướng dẫn cấu hình `VITE_GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAPS_MAP_ID`, hạn mức ngân sách và cơ chế fallback an toàn.
21. `docs/MAP_BEFORE_AFTER.md`: Báo cáo so sánh trực quan Before / After kèm 6 ảnh chụp màn hình đối chứng.

### 4.4. Hồ sơ Nghiệm thu Toàn diện & Bàn giao Hệ thống (Full System Acceptance & Handoff)
22. `docs/FULL_FRONTEND_AUDIT_REPORT.md`: Báo cáo tổng thể kiểm toán toàn bộ 19 module và 328 bài kiểm thử Playwright đạt 100% PASS.
23. `docs/MODULE_TEST_MATRIX.md`: Ma trận kiểm thử chi tiết 19 module theo từng đợt phát triển.
24. `docs/E2E_TEST_REPORT.md`: Báo cáo chạy 5 kịch bản tích hợp liên hoàn toàn hệ thống (E2E-01 đến E2E-05).
25. `docs/FORM_ENGINE_COMPATIBILITY_REPORT.md`: Báo cáo tính tương thích chuyên sâu với mã nguồn KoboToolbox / XLSForm / ODK.
26. `docs/GOOGLE_MAPS_TEST_REPORT.md`: Báo cáo nghiệm thu chức năng GIS theo trải nghiệm Google Maps.
27. `docs/RESPONSIVE_TEST_REPORT.md`: Báo cáo kiểm thử đáp ứng trên 3 dải độ phân giải (Desktop, Tablet, Mobile).
28. `docs/BUG_FIX_REPORT.md`: Nhật ký phát hiện và khắc phục dứt điểm 8 lỗi giao diện trong quá trình kiểm toán.
29. `docs/MOCK_DATA_INTEGRITY_REPORT.md`: Báo cáo cấu trúc kho dữ liệu MockStore và lưu trữ bền vững `munashi_toolbox_`.
30. `docs/BACKEND_HANDOFF_READINESS.md`: Đặc tả kỹ thuật chi tiết các REST API endpoints và dịch vụ Celery/PostGIS bàn giao cho Codex.
31. `docs/REMAINING_WORK.md`: Đánh giá ranh giới phạm vi công việc còn lại (hoàn toàn thuộc về Backend và DevOps).
32. `docs/FULL_FRONTEND_TEST_PROGRESS.md`: Bảng theo dõi tiến độ tổng thể cập nhật 328/328 tests PASSED.
33. `docs/FRONTEND_BATCH_PROGRESS.md`: Bảng theo dõi tiến độ 7 đợt cập nhật 100% COMPLETED.


