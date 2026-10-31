# MUNASHI TOOLBOX — BÁO CÁO KIỂM TOÁN TOÀN HỆ THỐNG

**Ngày kiểm toán:** 01/11/2026 (Asia/Saigon)  
**Repository:** `F:\Toolbox`  
**Phạm vi:** source, Git, kiến trúc, 19 module frontend, backend, database, API, Kobo compatibility, kiểm thử và kế hoạch tiếp theo.  
**Nguyên tắc:** chỉ đọc và kiểm tra an toàn; không sửa source, không ghi database, không chạy test có khả năng tạo dữ liệu/artifact trong repository.

## Quy ước trạng thái

- **VERIFIED WORKING:** đã chạy kiểm chứng an toàn trong lần audit này.
- **IMPLEMENTED:** có source tương đối đầy đủ nhưng chưa kiểm thử toàn diện.
- **PARTIAL:** chỉ hoàn thành một phần chuỗi nghiệp vụ.
- **MOCK ONLY:** chạy với mock/LocalStorage, không có chuỗi backend thật.
- **UI ONLY:** có giao diện nhưng thiếu logic nghiệp vụ đáng tin cậy.
- **NOT IMPLEMENTED:** không có triển khai tương ứng.
- **BLOCKED:** không thể xác minh do môi trường/phụ thuộc/quy định an toàn.
- **NOT TESTED:** chưa có bằng chứng chạy phù hợp.

---

# CHƯƠNG 1 — EXECUTIVE SUMMARY

Munashi Toolbox hiện là một hệ thống **frontend giàu chức năng kết hợp backend Django đang phát triển theo từng lát dọc**. Không thể gọi toàn hệ thống là hoàn thành hoặc tương đương KoboToolbox.

Kết luận theo tầng:

| Tầng | Trạng thái thực tế | Kết luận |
|---|---|---|
| Frontend | 19 module có UI; nhiều thao tác mock hoạt động | PARTIAL |
| Backend | Auth, Organizations, Audit, Projects, Form Assets/Versions/Deploy | PARTIAL |
| API | Có API thật cho các nhóm trên; các nhóm dữ liệu cốt lõi còn thiếu | PARTIAL |
| Database | SQLite hoạt động, 22 bảng, migrations đồng bộ | VERIFIED WORKING ở development |
| PostgreSQL/PostGIS | Có cấu hình Compose nhưng daemon Docker không chạy | BLOCKED |
| Redis/Celery | Có service Compose; chưa có runtime/task được xác minh | BLOCKED/PARTIAL |
| Kobo/OpenRosa | Không có OpenRosa/KoboCollect/API v2 | NOT IMPLEMENTED |
| Production readiness | Thiếu submissions/media/offline sync, test backend, hardening | NOT READY |

Điểm tiến triển mới nhất là commit `b0f3844`: GIS chuyển sang OpenFreeMap + MapLibre GL. Backend đã thêm app `projects` với project lifecycle, collaborators, ownership, form assets và versions. Frontend dùng API thật mặc định cho Auth, Organizations, Audit, Projects và Forms; các service còn lại vẫn mock.

Không module nào đạt mức **VERIFIED WORKING toàn chuỗi production** theo tiêu chí `Frontend -> HTTP API -> Backend -> Database -> restart/E2E`. Phần gần nhất là Auth/Organizations/Projects/Form, nhưng thiếu backend tests và E2E cô lập có database assertions.

---

# CHƯƠNG 2 — REPOSITORY & GIT

## 2.1 Trạng thái Git

- Repository root: `F:/Toolbox`.
- Branch: `master`.
- HEAD: `b0f3844da4c710304da71a8bc9fabc60ef21e1dc`.
- Commit: `feat(gis): migrate basemap to OpenFreeMap + MapLibre GL, eliminate CARTO watermark, and fix overlapping popups (27/27 tests pass)`.
- Ngày commit: 01/11/2026.
- `git status --short`: không có output; working tree sạch tại thời điểm chụp trạng thái.

## 2.2 Cấu trúc chính

| Đường dẫn | Nội dung | Mức hoàn thiện |
|---|---|---|
| `frontend/` | React/TypeScript/Vite, UI, services, browser scripts | PARTIAL |
| `backend/` | Django/DRF, SQLite, 5 app nghiệp vụ/core | PARTIAL |
| `docker/` | PostgreSQL, Redis, backend, Celery worker/beat | cấu hình có; runtime BLOCKED |
| `tests/` | tồn tại nhưng không có test được Django discovery | EMPTY/INCOMPLETE |
| `docs/` | tài liệu bàn giao và audit lịch sử | tham khảo, có tuyên bố lỗi thời |
| root Markdown | kiến trúc/API/schema/test/limitations | tài liệu thiết kế, không phải bằng chứng runtime |

Các commit frontend được báo cáo trước đó vẫn nằm trong lịch sử, nhưng trạng thái hiện tại phải lấy HEAD mới nhất làm chuẩn.

---

# CHƯƠNG 3 — SYSTEM ARCHITECTURE

## 3.1 Frontend

- React `19.3.1`, React Router `7.18.5`, TypeScript `~7.0.2`, Vite `8.3.5`.
- UI: Tailwind CSS, Lucide, Recharts.
- GIS: MapLibre GL `6.16.0`; Leaflet vẫn được dùng cho GPS preview.
- Adapter boundary: `frontend/src/services/index.ts`.
- `VITE_USE_MOCK=true` chọn mock cho Auth/Org/Audit/Project/Form; nếu không, năm service này dùng HTTP API thật.
- Submission, Reports, Webhook, AI, Admin, Library, Attachment và Map vẫn xuất mock service không phụ thuộc biến môi trường.

## 3.2 Backend

- Active runtime: Python `3.14.7`, Django `6.1.2`.
- Khai báo dependency lại yêu cầu Django `>=5.1,<5.2`; đây là sai lệch môi trường nghiêm trọng.
- Django apps: `core`, `authentication`, `organizations`, `projects`, `audit` cùng các app framework/DRF/JWT/schema.
- Xác thực: SimpleJWT và session authentication; mặc định API yêu cầu authenticated.
- CORS, CSRF, Django security/session/auth middleware được cấu hình.
- Storage: local `MEDIA_ROOT`; chưa có object storage production.

## 3.3 Infrastructure

`docker/docker-compose.yml` khai báo `munashi-db`, `munashi-redis`, `munashi-backend`, `munashi-worker`, `munashi-beat`. Docker daemon không truy cập được, vì vậy không có bằng chứng PostgreSQL/PostGIS/Redis/Celery đang chạy.

## 3.4 Luồng dữ liệu hiện tại

```text
Auth / Organizations / Projects / Forms / Audit
Frontend -> fetch API -> Django/DRF -> SQLite

Submissions / Reports / Exports / Webhooks / AI / Library / Attachments / Admin
Frontend -> mock service -> LocalStorage/in-memory/browser Blob
```

---

# CHƯƠNG 4 — FRONTEND FEATURE INVENTORY

## A. Survey Engine Compatibility

- **Route:** `/forms/:id/fill`.
- **Source:** `PublicSurveyPage.tsx`, `QuestionRenderer.tsx`, `surveyUtils.ts`.
- **Có:** text/numeric/date/time/select/media/GPS/repeat/group UI, relevance, constraints, calculations, cascading choices, multilingual display, draft/review/success flow.
- **Thao tác:** nhập dữ liệu, chuyển bước/full form, validate phía client, lưu/khôi phục draft, queue offline cục bộ.
- **Mock:** form schema và submission service; offline queue chỉ ở LocalStorage.
- **Backend/API:** Form API có thể lấy schema từ `FormAsset`; chưa có Submission API.
- **Test:** có `survey_engine_audit_test.mjs`; không chạy lại runtime vì có thể tạo LocalStorage/screenshots. Kiểm tra source xác nhận script tự quản lý assertion thay vì Playwright Test.
- **Giới hạn:** evaluator tự viết chỉ là tập con XPath/ODK; không có XForm/Enketo/OpenRosa reference suite.
- **Cần tiếp:** engine chuẩn, Submission API, media upload, sync/idempotency.
- **Trạng thái:** PARTIAL.

## B. Advanced Form Builder

- **Route:** `/projects/:id`, tab Form Builder.
- **Source:** `FormBuilderTab.tsx`.
- **Có:** add/edit/delete/reorder câu hỏi, choices editor, groups/repeats, skip/calculation editors, multilingual fields, preview, version/deploy UI.
- **Thao tác:** builder tương tác được; schema có adapter thật `formService`.
- **Mock:** một số import/export/library insertion và hành vi nâng cao vẫn dựa client/mock.
- **Backend/API:** `FormSchemaView`, `FormDeployView`; models `FormAsset`, `FormAssetVersion`.
- **Test:** integration script tồn tại, nhưng không có backend unit test được discovery.
- **Giới hạn:** schema JSON chưa được chứng minh chuyển thành XForm hợp chuẩn; file component gần 100 KB gây khó bảo trì.
- **Cần tiếp:** canonical validation, immutable version rules, pyxform/Enketo PoC.
- **Trạng thái:** PARTIAL/IMPLEMENTED.

## C. Form Library

- **Route:** `/library`.
- **Source:** `FormLibraryPage.tsx`, mock library service.
- **Có:** templates, question blocks, collections, tìm kiếm/lọc, create/delete custom collection/block, xem trước và reuse.
- **Thao tác:** CRUD trong mock/LocalStorage.
- **Mock:** toàn bộ persistence/library catalog.
- **Backend/API:** không có model/route library.
- **Test:** browser script Batch 02 cũ; không có real E2E.
- **Giới hạn:** không có sharing/version/ownership của library asset.
- **Cần tiếp:** library models/API và import vào FormAsset thật.
- **Trạng thái:** MOCK ONLY.

## D. XLSForm Import/Export

- **Route:** project Form Builder/Downloads.
- **Source:** `FormBuilderTab.tsx`, mock `importXlsform`/`exportXlsform`.
- **Có:** UI chọn file, preview, replace/append, validation client, export JSON/XML/XLSX-labelled flow.
- **Thao tác:** parser/browser Blob tạo output ở client.
- **Mock:** persistence và phần lớn conversion.
- **Backend/API:** dependency `pyxform`, `openpyxl`, `lxml` được khai báo nhưng không có endpoint import/export tương ứng.
- **Test:** chưa có pyxform reference corpus.
- **Giới hạn:** chưa chứng minh workbook/XForm tương thích XLSForm chuẩn.
- **Cần tiếp:** server conversion, structured validation errors, round-trip tests.
- **Trạng thái:** PARTIAL.

## E. Dynamic Data Attachments

- **Route:** `/projects/:id`, Attachments tab.
- **Source:** `DataAttachmentsTab.tsx`, mock attachment service.
- **Có:** linked project/source, field mapping, CSV-like attachment, sync UI, `pulldata()` lookup simulator, static media UI.
- **Thao tác:** create/delete/sync/test lookup trên mock.
- **Mock:** toàn bộ dữ liệu và synchronization.
- **Backend/API:** không có attachment/media/source model.
- **Test:** chỉ browser mock.
- **Giới hạn:** không có checksum, access control, job sync hay file storage.
- **Cần tiếp:** storage + attachment tables/API + lookup engine.
- **Trạng thái:** MOCK ONLY.

## F. Sharing & Permissions

- **Route:** project Sharing tab.
- **Source:** `SharingTab.tsx`, `ProjectCollaborator` backend.
- **Có:** collaborator list, role UI, row/conditional permission UI, public/anonymous settings.
- **Thao tác:** collaborator API thật có list/create/update/delete khi real profile được dùng.
- **Mock:** row-level/conditional/public access semantics chưa có server enforcement đầy đủ.
- **Backend/API:** project collaborator routes và Organization permissions.
- **Test:** không có backend permission suite; HTTP unauthenticated probe trả 401.
- **Giới hạn:** quyền được kiểm tra thủ công trong views, chưa chứng minh tenant isolation toàn diện.
- **Cần tiếp:** object permission policy và negative cross-tenant tests.
- **Trạng thái:** PARTIAL.

## G. Project Ownership Transfer

- **Route:** project Sharing tab.
- **Source:** `SharingTab.tsx`, `ProjectOwnershipTransferView`, `OwnershipTransferRecord`.
- **Có:** confirmation/security UI, reason/history, DB record transfer.
- **Thao tác:** GET history và POST transfer có source.
- **Mock:** một số confirmation UX/history fixture khi mock profile.
- **Backend/API:** `/projects/{id}/ownership/`.
- **Test:** chưa có atomicity/last-owner/cross-org automated tests.
- **Giới hạn:** chưa được chứng minh transaction/permission ở mọi edge case.
- **Cần tiếp:** transaction tests, notification and audit consistency.
- **Trạng thái:** IMPLEMENTED/PARTIAL.

## H. Project Views & Management

- **Route:** `/projects`, `/projects/:id`.
- **Source:** `ProjectsListPage.tsx`, `ProjectDetailPage.tsx`, `projectService.ts`.
- **Có:** list/search/filter, create/update/delete, clone, archive/restore, trash, collaborators, ownership, saved-view-like UI.
- **Thao tác:** API thật cho core project lifecycle; DB chứa 12 projects.
- **Mock:** saved views/bulk behavior chưa có backend model riêng.
- **Backend/API:** đầy đủ routes project/trash/clone/detail cho phạm vi hiện tại.
- **Test:** integration scripts có assertions; không có Django tests.
- **Giới hạn:** OpenAPI không suy luận được nhiều APIViews.
- **Cần tiếp:** permission tests, pagination, saved views model.
- **Trạng thái:** PARTIAL, gần hoàn thiện nhất trong nhóm nghiệp vụ.

## I. Advanced Submission Management

- **Route:** project Data tab.
- **Source:** `DataSubmissionsTab.tsx`, mock submission service.
- **Có:** table, search/filter, edit/detail/duplicate/delete, validation status, bulk actions, media/repeat display, history-like UI.
- **Thao tác:** tương tác trên mock records.
- **Mock:** toàn bộ submissions.
- **Backend/API/DB:** không có.
- **Test:** browser mock only.
- **Giới hạn:** không có concurrency, history, permission, durable media.
- **Cần tiếp:** submission/repeat/revision models và APIs.
- **Trạng thái:** MOCK ONLY.

## J. Field Data Collection

- **Route:** `/forms/:id/fill`.
- **Source:** `PublicSurveyPage.tsx` và survey components.
- **Có:** step/full form, draft recovery, GPS/camera/audio UI, review, pending queue.
- **Thao tác:** lưu draft/queue trong trình duyệt; geolocation/media phụ thuộc browser.
- **Mock:** submit và queue synchronization.
- **Backend/API:** không có submission/media/OpenRosa endpoint.
- **Test:** mock browser scenarios.
- **Giới hạn:** offline không có service-worker/application cache protocol hay retry/idempotency server.
- **Cần tiếp:** real submission + offline sync.
- **Trạng thái:** PARTIAL UI/MOCK.

## K. Advanced Reports

- **Route:** project Reports tab.
- **Source:** `ReportsTab.tsx`, Recharts, mock report service.
- **Có:** KPI cards, charts, filters, aggregation presentation.
- **Thao tác:** lọc/render mock data.
- **Mock:** dataset và aggregation.
- **Backend/API/DB:** không có report query endpoints/materialization.
- **Test:** browser mock.
- **Giới hạn:** không phản ánh submissions thật.
- **Cần tiếp:** aggregation APIs và authorization/performance tests.
- **Trạng thái:** MOCK ONLY.

## L. Advanced GIS Maps

- **Route:** project Map tab; GPS preview trong survey.
- **Source:** `MapViewTab.tsx`, `mapService.ts`, `GpsMapPreview.tsx`.
- **Có:** MapLibre canvas, markers/clusters, popup, style switcher, fit bounds, filters, Google Maps direction link, coordinate copy.
- **Nhà cung cấp:** OpenFreeMap Liberty/Bright/Positron; Esri World Imagery/labels; OpenStreetMap; OpenTopoMap. GPS preview dùng Leaflet + OSM. Google chỉ là URL chỉ đường, không phải Google Maps JS API.
- **CARTO/API key:** source kiểm tra migration xác nhận không gọi CARTO và không hiển thị `API KEY REQUIRED`; runtime test 27/27 được ghi ở commit nhưng không chạy lại do hạn chế artifact.
- **Mock:** location data và map service project data.
- **Backend/API/DB:** không có PostGIS/spatial endpoint.
- **Giới hạn:** phụ thuộc tile service bên ngoài; cần kiểm tra terms/rate limits và fallback.
- **Cần tiếp:** GIS trên submissions thật, PostGIS/GeoJSON API.
- **Trạng thái:** frontend IMPLEMENTED; end-to-end PARTIAL.

## M. Data Export Management

- **Route:** project Downloads tab.
- **Source:** `DownloadsTab.tsx`, mock report/export functions.
- **Có:** XLSX/CSV/GeoJSON/KML/ZIP job/history UI.
- **Thao tác:** browser-generated/mock download behavior.
- **Mock:** jobs, history, media ZIP; không có Celery result.
- **Backend/API/DB:** không có export model/endpoint/task.
- **Test:** mock only.
- **Giới hạn:** không có durable file, retention, authorization.
- **Cần tiếp:** Celery jobs + object storage.
- **Trạng thái:** MOCK ONLY/PARTIAL client export.

## N. Organization Management

- **Route:** `/organizations` và org switcher.
- **Source:** `OrganizationsPage.tsx`, `OrgContext.tsx`, `orgService.ts`; backend organizations app.
- **Có:** org CRUD phạm vi hiện tại, members, invitation, roles, switching, settings/usage/plan UI.
- **Thao tác:** real adapter và database tables; DB có 20 organizations, 29 memberships, 9 invitations.
- **Mock:** mock profile vẫn tồn tại; invitation delivery không có email worker.
- **Backend/API:** organization/member/invite/usage/plan routes.
- **Test:** 401 boundary verified; authenticated E2E không chạy trong audit để tránh writes.
- **Giới hạn:** thiếu automated tenant isolation/last-owner rules.
- **Cần tiếp:** RBAC hardening, invitation delivery, tests.
- **Trạng thái:** IMPLEMENTED/PARTIAL.

## O. Account Security & SSO

- **Route:** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/profile`.
- **Source:** Auth pages/context/API; authentication models/views/MFA.
- **Có:** password hashing, JWT, blacklist logout, profile/password, TOTP setup/verify/disable, backup codes, API token hashing.
- **Thao tác:** API source và DB users/JWT tables; protected probes trả 401.
- **Mock/UI-only:** SSO settings; demo text còn gợi ý OTP `123456`; forgot/reset-password chưa triển khai token/email lifecycle an toàn.
- **Backend/API:** Auth endpoints tồn tại.
- **Test:** không có Django security tests.
- **Giới hạn:** default secret/DEBUG và version drift cần hardening; SSO chưa có.
- **Cần tiếp:** password reset thực, refresh client, rate limiting, SSO nếu ưu tiên.
- **Trạng thái:** PARTIAL.

## P. Billing & Usage

- **Route:** `/billing` và org plan/usage.
- **Source:** `BillingPage.tsx`, Organization usage/plan views.
- **Có:** plans, quota gauges, billing history/upgrade UI.
- **Thao tác:** server có synthetic usage response và cập nhật trường plan.
- **Mock/UI-only:** payment, invoices, subscription lifecycle, provider webhooks.
- **Backend/API:** `/organizations/{id}/usage/`, `/plan/`.
- **Test:** không có billing integration tests.
- **Giới hạn:** không được gọi là billing thật.
- **Cần tiếp:** entitlement/ledger/provider integration sau core survey.
- **Trạng thái:** PARTIAL/UI-MOCK.

## Q. Webhook & Integrations

- **Route:** project Webhooks tab.
- **Source:** `WebhooksTab.tsx`, mock webhook service.
- **Có:** CRUD, event selection, delivery/payload/status UI, test/retry presentation.
- **Thao tác:** mock only.
- **Mock:** HMAC, delivery logs, retry và SSRF protection đều chưa có backend proof.
- **Backend/API/DB:** không có.
- **Test:** browser script không chứng minh network security.
- **Giới hạn:** SSRF là rủi ro cao nếu triển khai vội.
- **Cần tiếp:** safe dispatcher, HMAC, DNS/IP validation, retry persistence.
- **Trạng thái:** MOCK ONLY.

## R. AI Processing

- **Route:** project AI Studio tab.
- **Source:** `AiStudioTab.tsx`, mock AI service.
- **Có:** transcription/translation/job/review/confidence UI.
- **Thao tác:** mock job transitions.
- **Mock:** provider calls và results.
- **Backend/API/DB:** dependencies provider có trong requirements nhưng không có app/model/worker.
- **Test:** mock only.
- **Giới hạn:** chưa có consent/PII/cost/retry policies.
- **Cần tiếp:** thực hiện sau core collection, qua worker và provider abstraction.
- **Trạng thái:** MOCK ONLY.

## S. Audit & Administration

- **Route:** `/audit`, `/admin`.
- **Source:** `AuditLogsPage.tsx`, `AdminPage.tsx`, audit backend, mock admin service.
- **Có:** persisted audit events, filtering/list; JSON diff and health/jobs/storage UI.
- **Thao tác:** Audit API thật; DB có 184 audit events. Health endpoint thật trả 200.
- **Mock:** background jobs/storage/system metrics phần admin.
- **Backend/API:** `/audit-logs/`, `/health/`.
- **Test:** unauthenticated audit trả 401; health 200.
- **Giới hạn:** audit caps 100, thiếu pagination/retention/privacy controls.
- **Cần tiếp:** admin authorization, real probes, pagination/retention.
- **Trạng thái:** PARTIAL.

---

# CHƯƠNG 5 — BACKEND IMPLEMENTATION

| Nhóm backend | Source hiện có | DB | Frontend real adapter | Trạng thái |
|---|---|---:|---:|---|
| Core/health | health view | n/a | không | VERIFIED WORKING |
| Authentication | models/serializers/views/MFA/JWT | Có | Có | PARTIAL |
| Organizations/RBAC | org/member/invite/permissions | Có | Có | PARTIAL |
| Audit | event model/list/log helper | Có | Có | PARTIAL |
| Projects | lifecycle/trash/clone | Có | Có | PARTIAL |
| Collaborators/Ownership | models/views | Có | Có qua project service | PARTIAL |
| Form Assets/Versions | models/schema/deploy views | Có | Có | PARTIAL |
| Form Engine/XForm | không có engine server | Không | client subset | NOT IMPLEMENTED |
| Submissions/Media | không có | Không | mock | NOT IMPLEMENTED |
| OpenRosa/Offline | không có | Không | LocalStorage only | NOT IMPLEMENTED |
| Reports/GIS/Exports | không có app | Không | mock | NOT IMPLEMENTED |
| Webhooks/AI | không có app/worker | Không | mock | NOT IMPLEMENTED |
| Administration | health + audit; metrics mock | một phần | mixed | PARTIAL |

Celery/Redis, pyxform, OpenAI/Google libraries mới chỉ được khai báo dependency; khai báo không chứng minh implementation.

---

# CHƯƠNG 6 — DATABASE STATUS

## 6.1 Engine/runtime

- Django đang kết nối `backend/db.sqlite3`.
- Read-only ORM/SQL probe thành công.
- 22 tables.
- Tất cả migrations hiện có được đánh dấu applied; `migrate --plan` trả “No planned migration operations”.
- PostgreSQL/PostGIS/Redis không xác minh được vì Docker daemon không chạy.

## 6.2 Bảng nghiệp vụ và số bản ghi

| Bảng | Quan hệ/chức năng | Rows |
|---|---|---:|
| `munashi_users` | custom user | 19 |
| `munashi_api_tokens` | FK user, token hash | 0 |
| `munashi_organizations` | FK owner | 20 |
| `munashi_org_members` | FK org/user, unique pair | 29 |
| `munashi_org_invitations` | FK org/inviter, unique token | 9 |
| `munashi_projects` | FK organization/owner | 12 |
| `munashi_project_collaborators` | FK project/user, unique pair | 4 |
| `munashi_ownership_transfers` | project/old/new owner | 4 |
| `munashi_form_assets` | one-to-one project | 12 |
| `munashi_form_asset_versions` | FK form asset/creator | 4 |
| `munashi_audit_events` | nullable FK user | 184 |

Framework tables gồm Django auth/content/admin/session/migrations và JWT blacklist/outstanding token; tổng 22 bảng. Chưa có bảng submission, repeat, attachment, export, webhook, AI, billing ledger hay GIS geometry.

Dữ liệu được lưu thật trong file SQLite, nhưng persistence qua container/restart production chưa được xác minh. Không có dữ liệu nào bị sửa trong audit.

---

# CHƯƠNG 7 — API INVENTORY

Các probe GET an toàn: `/health/` và `/api/schema/` trả 200; các route protected Auth/Org/Project/Audit trả 401 khi không có credentials. Điều này chứng minh routing và permission boundary, không chứng minh authenticated CRUD đầy đủ.

| Method | Endpoint | View | Auth/quyền | Model | Frontend | Trạng thái/test |
|---|---|---|---|---|---|---|
| GET | `/api/v1/health/` | HealthCheckView | public | DB connection | admin/ops gián tiếp | VERIFIED 200 |
| POST | `/auth/register/` | RegisterView | public | User/Audit | Auth | IMPLEMENTED |
| POST | `/auth/login/` | LoginView | public | User/Audit/JWT | Auth | IMPLEMENTED |
| POST | `/auth/logout/` | LogoutView | authenticated | blacklist/Audit | Auth | IMPLEMENTED |
| POST | `/auth/token/refresh/` | TokenRefreshView | refresh token | JWT | client chưa hoàn chỉnh | PARTIAL |
| GET | `/auth/me/` | MeView | authenticated | User | Auth | VERIFIED 401 boundary |
| PUT | `/auth/profile/` | UpdateProfileView | authenticated | User/Audit | Profile | IMPLEMENTED |
| POST | `/auth/change-password/` | ChangePasswordView | authenticated | User/Audit | Profile | IMPLEMENTED |
| POST | `/auth/forgot-password/` | ForgotPasswordView | public | none | Forgot page | UI-like response only |
| POST | `/auth/reset-password/` | ResetPasswordView | public | none | Reset page | INSECURE/PARTIAL |
| POST | `/auth/mfa/setup/` | MfaSetupView | authenticated | User | Profile | IMPLEMENTED |
| POST | `/auth/mfa/verify/` | MfaVerifyView | authenticated | User/Audit | Login/Profile | PARTIAL contract |
| POST | `/auth/mfa/disable/` | MfaDisableView | authenticated | User/Audit | Profile | IMPLEMENTED |
| GET/POST | `/auth/tokens/` | ApiTokenListCreateView | owner | ApiToken | Profile | IMPLEMENTED |
| DELETE | `/auth/tokens/{id}/` | ApiTokenDeleteView | owner | ApiToken | Profile | IMPLEMENTED |
| GET/POST | `/organizations/` | OrganizationListCreateView | authenticated | Org/Member | Org | VERIFIED 401; source present |
| GET/PUT | `/organizations/{id}/` | OrganizationDetailView | member/admin | Organization | Org | IMPLEMENTED |
| GET | `/organizations/{id}/members/` | OrganizationMembersView | member | Member | Org | IMPLEMENTED |
| POST | `/organizations/{id}/members/invite/` | OrganizationInviteView | admin/owner | Invitation | Org | PARTIAL, no delivery |
| POST | `/organizations/invitations/accept/` | AcceptInviteView | authenticated | Invite/Member | incomplete | IMPLEMENTED |
| PUT/DELETE | `/organizations/{id}/members/{memberId}/` | MemberDetailView | admin/owner | Member | Org | IMPLEMENTED |
| GET | `/organizations/{id}/usage/` | UsageView | member | computed | Billing | PARTIAL/synthetic |
| PUT | `/organizations/{id}/plan/` | PlanUpgradeView | owner | Organization | Billing | not real billing |
| GET/POST | `/projects/` | ProjectListCreateView | authenticated/org scope | Project/FormAsset | Projects | VERIFIED 401; source present |
| GET/PUT/DELETE | `/projects/{id}/` | ProjectDetailView | project access | Project | Projects | IMPLEMENTED |
| POST | `/projects/{id}/clone/` | ProjectCloneView | project access | Project/Form | Projects | IMPLEMENTED |
| GET | `/projects/trash/` | ProjectTrashListView | authenticated | Project | Projects | VERIFIED 401 |
| POST | `/projects/trash/{id}/` | ProjectTrashListView | project access | Project | Projects | IMPLEMENTED |
| GET/POST | `/projects/{id}/collaborators/` | CollaboratorsView | project access | Collaborator | Sharing | IMPLEMENTED |
| PUT/DELETE | `/projects/{id}/collaborators/{id}/` | CollaboratorDetailView | project access | Collaborator | Sharing | IMPLEMENTED |
| GET/POST | `/projects/{id}/ownership/` | OwnershipTransferView | owner/access | Transfer/Project | Sharing | PARTIAL |
| GET/PUT | `/projects/{id}/form/` | FormSchemaView | project access | FormAsset | Builder | IMPLEMENTED |
| POST | `/projects/{id}/form/deploy/` | FormDeployView | project access | FormAssetVersion | Builder | PARTIAL deployment |
| GET | `/audit-logs/` | AuditEventListView | authenticated | AuditEvent | Audit | VERIFIED 401 boundary |

OpenAPI trả 200 nhưng drf-spectacular báo không suy luận được serializer cho nhiều APIViews, JWT bearerFormat trùng và operationId collision cho Org/Project/Trash. Contract hiện chưa đủ tin cậy để generate client.

---

# CHƯƠNG 8 — KOBO COMPATIBILITY

| Kobo Feature | Munashi Implementation | Evidence | Compatibility | Remaining Work |
|---|---|---|---|---|
| XLSForm | client parser/UI; dependency pyxform | mock service/requirements | Một phần, chưa xác minh chuẩn | server converter + corpus |
| XForm | XML-like client output, không canonical | không có endpoint/engine | Chưa tương thích | pyxform generation/validation |
| Enketo | không tích hợp | không có package/service | NOT IMPLEMENTED | PoC/integration decision |
| Formpack | không tích hợp | không có code | NOT IMPLEMENTED | dùng/đánh giá cho export/report |
| OpenRosa | không route | URL registry | NOT IMPLEMENTED | formList/form/media/submission |
| KoboCollect | không test kết nối | không có server protocol | NOT IMPLEMENTED | OpenRosa sandbox/device test |
| Form Versioning | DB version JSON | FormAssetVersion | PARTIAL | immutable XForm/deploy semantics |
| Skip Logic | custom evaluator | surveyUtils | PARTIAL | reference semantic tests |
| Validation | client constraints | survey components | PARTIAL | XPath/XForms parity |
| Calculation | custom functions | surveyUtils | PARTIAL | XPath function coverage |
| Repeat Groups | UI/schema | renderer/builder | PARTIAL | server repeat persistence |
| Choice Filters | client subset | evaluator/forms | PARTIAL | reference XLSForm tests |
| Dynamic Attachments | mock lookup/sync | attachment mock | MOCK ONLY | file storage + pulldata engine |
| Submission Storage | LocalStorage only | mock service | NOT COMPATIBLE | server models/APIs |
| KPI API v2 | unrelated `/api/v1` | Django URLs | NOT IMPLEMENTED | explicitly scoped compatibility |
| Offline Sync | local queue | PublicSurveyPage | PARTIAL UI | durable sync/conflicts/idempotency |
| Media Attachments | browser UI/mock | survey/attachment UI | MOCK ONLY | object storage/protocol/security |

Khuyến nghị: backend độc lập cho domain Munashi, nhưng dùng pyxform và engine XForms đã được kiểm chứng thay vì tự mở rộng evaluator. Trước quyết định lớn, chạy PoC với 10–20 XLSForms chuẩn qua pyxform + Enketo và một OpenRosa sandbox cho KoboCollect. Nếu nhúng/copy KPI hoặc Kobo stack cần đánh giá AGPL và chi phí vận hành.

---

# CHƯƠNG 9 — TEST RESULTS

| Kiểm tra | Total | Pass | Fail | Skipped | Blocked/ghi chú |
|---|---:|---:|---:|---:|---|
| Django system check | 1 | 1 | 0 | 0 | 0 |
| Migration synchronization | 1 | 1 | 0 | 0 | 0 |
| TypeScript `--noEmit` | 1 | 1 | 0 | 0 | 0 |
| Oxlint | 1 | command pass | 0 | 0 | nhiều warnings |
| Django test discovery | 0 | 0 | 0 | 0 | không có test |
| Full frontend build | 0 | 0 | 0 | 0 | không chạy vì lệnh ghi `dist` trái quy định chỉ sửa report |
| Browser runtime suites | không tổng hợp | không chạy lại | — | — | có nguy cơ LocalStorage/screenshot/data writes |
| PostgreSQL/Redis/Celery | 0 | 0 | 0 | 0 | Docker daemon unavailable |

## Đánh giá tuyên bố 328/328

- Có 18 script `.mjs` hiện tại; không có `npm test`, Playwright config/project manifest hay test registry chuẩn.
- Các script dùng hàm assertion tùy biến; nhiều script có `catch`, một số script cũ từng có khả năng in FAIL nhưng không trả exit code lỗi.
- Các file integration mới có nhiều assertion tokens (`batch_01`: 55, `batch_02`: 41), nhưng không thay thế backend unit/API/permission tests.
- Phần lớn 328 check lịch sử chạy trên mock/LocalStorage và hard-coded Vietnamese labels/data.
- Django runner phát hiện đúng **0 tests**.

Do đó không thể tái khẳng định “328/328 = toàn hệ thống hoàn thành”. Các check frontend chỉ chứng minh UI/mock ở thời điểm chạy tương ứng. Commit GIS ghi 27/27 nhưng audit này chỉ xác minh source test và provider migration, không tái chạy browser suite.

---

# CHƯƠNG 10 — SECURITY & TECHNICAL RISKS

| Mức | Rủi ro | Ảnh hưởng |
|---|---|---|
| Critical | Reset-password không có token lifecycle thực | có thể tạo hiểu nhầm bảo mật/chức năng |
| High | Không có automated RBAC/tenant isolation tests | rò rỉ dữ liệu chéo tổ chức/dự án |
| High | Submissions/media chưa có backend | chưa thể thu thập dữ liệu thật |
| High | Django runtime 6.1.2 lệch requirements `<5.2` | môi trường không tái lập |
| High | SECRET_KEY/DEBUG có fallback development | nguy hiểm khi deploy sai cấu hình |
| High | OpenAPI thiếu nhiều operation | contract drift/client lỗi |
| High | Custom XPath engine chưa chuẩn | form có thể cho kết quả khác Kobo/ODK |
| Medium | Offline queue không có idempotency/conflict | mất/trùng submission |
| Medium | Audit, invitations, JWT data tăng trong SQLite dev | cần retention/test isolation |
| Medium | Billing/SSO/Webhook/AI UI dễ bị hiểu là thật | sai kỳ vọng sản phẩm |
| Medium | React hook/purity warnings | state stale/render không ổn định |
| Medium | FormBuilder là component rất lớn | khó test/bảo trì |
| Medium | External tile services | rate limits/availability/terms |

Ngoài ra, source chứa một số chuỗi mojibake tiếng Việt trong backend; cần chuẩn hóa UTF-8. `User.organization_id` dạng chuỗi song song với membership có nguy cơ tạo hai nguồn sự thật.

---

# CHƯƠNG 11 — FEATURE COMPLETION MATRIX

| Module | Frontend | Mock | API | Backend | Database | Tests | Status |
|---|---|---|---|---|---|---|---|
| A Survey Engine | Có | Có | Form read | Client engine | Form only | browser | PARTIAL |
| B Form Builder | Có | Có/real mixed | Có | Có form/version | Có | integration scripts | PARTIAL |
| C Form Library | Có | Có | Không | Không | Không | mock | MOCK ONLY |
| D XLSForm | Có | Có | Không | dependency only | Không | no corpus | PARTIAL |
| E Attachments | Có | Có | Không | Không | Không | mock | MOCK ONLY |
| F Permissions | Có | Có/real mixed | Có | collaborator/org roles | Có | no permission suite | PARTIAL |
| G Ownership | Có | Có/real mixed | Có | Có | Có | no backend tests | PARTIAL |
| H Projects | Có | Có/real mixed | Có | Có | Có | integration scripts | PARTIAL |
| I Submissions | Có | Có | Không | Không | Không | mock | MOCK ONLY |
| J Field Collection | Có | Có | Không | Không | Không | mock | PARTIAL/MOCK |
| K Reports | Có | Có | Không | Không | Không | mock | MOCK ONLY |
| L GIS | Có | data mock | Không | Không spatial | Không | 27 checks claimed | PARTIAL |
| M Exports | Có | Có | Không | Không | Không | mock | MOCK ONLY |
| N Organizations | Có | Có/real | Có | Có | Có | no backend suite | PARTIAL |
| O Security | Có | Có/real | Có | Có phần lớn | Có | no backend suite | PARTIAL |
| P Billing | Có | Có/synthetic | partial | fields only | org fields | mock | PARTIAL/UI |
| Q Webhooks | Có | Có | Không | Không | Không | mock | MOCK ONLY |
| R AI | Có | Có | Không | Không | Không | mock | MOCK ONLY |
| S Audit/Admin | Có | mixed | Audit/health | partial | Audit | boundary probes | PARTIAL |

---

# CHƯƠNG 12 — REMAINING WORK

Ưu tiên theo dependency:

1. Ổn định foundation: pin Python/Django, environment profiles, PostgreSQL test DB, strict runners.
2. Hoàn thiện và kiểm thử Auth/Organizations/Project permissions đang có.
3. Quyết định form engine bằng PoC pyxform/Enketo/OpenRosa.
4. Xây Submission/Repeat/Revision/Media models và APIs.
5. Xây offline synchronization và OpenRosa/KoboCollect nếu compatibility là mục tiêu.
6. Nối Reports/GIS/Exports với submissions thật và PostGIS/Celery.
7. Sau core mới triển khai Webhooks, Admin metrics, AI, Billing/SSO.

Các phụ thuộc chính: Reports/Maps/Exports phụ thuộc Submission; Offline/OpenRosa phụ thuộc Deployment + Submission + Media; Webhooks/AI phụ thuộc Submission và background jobs; Billing phụ thuộc entitlement model; mọi module phụ thuộc RBAC đúng.

---

# CHƯƠNG 13 — NEXT DEVELOPMENT PLAN

## Module 1 — Authentication & Security completion

- **Mục tiêu:** biến Auth hiện có thành lát dọc an toàn và test được.
- **Lý do:** mọi API thật phụ thuộc authentication.
- **Tận dụng:** User/ApiToken, JWT, MFA, Audit, frontend AuthContext/API.
- **Backend/API:** reset-token/email lifecycle, refresh handling, rate limits, MFA challenge contract.
- **Database:** PasswordResetToken hashed/expiry/consumed; indexes/retention.
- **Frontend:** refresh interceptor, MFA/reset error states, bỏ demo shortcut khỏi production.
- **Tests:** unit/API/security, inactive users, token ownership, reset replay, MFA backup codes.
- **Nghiệm thu:** real browser flow qua isolated DB; negative tests và restart persistence pass.

## Module 2 — Organizations/Projects RBAC hardening

- **Mục tiêu:** khóa chặt tenant/project boundary cho source đã có.
- **Lý do:** đang làm dở và chặn Forms/Submissions.
- **Tận dụng:** Org/Member/Invite/Project/Collaborator/Ownership models/views/adapters.
- **Backend/API:** consistent permission classes, last-owner rules, invitation delivery, pagination.
- **Database:** constraints/indexes; xử lý `User.organization_id` để membership là source of truth.
- **Frontend:** đồng bộ org switch, errors/403, collaborator roles.
- **Tests:** cross-org access denial, ownership transaction, trash/restore/clone, invite acceptance.
- **Nghiệm thu:** không thể đọc/sửa project ngoài quyền; audit đầy đủ; contract OpenAPI sạch.

## Module 3 — Form Asset/Versioning + Form Engine PoC

- **Mục tiêu:** xác minh kiến trúc XLSForm/XForm trước khi mở rộng builder.
- **Lý do:** Form models/API đã có nhưng compatibility là điểm rủi ro lớn.
- **Tận dụng:** FormAsset/Version, builder schema, survey renderer, pyxform dependency.
- **Backend/API:** import/validate/convert/export; immutable deployment artifact.
- **Database:** metadata/checksum/source/result/validation errors cho version.
- **Frontend:** nối import/export/preview với API thật.
- **Tests:** 10–20 reference XLSForms, repeat/relevance/calculation/choice filter/multilingual/media round trips; Enketo comparison.
- **Nghiệm thu:** decision record rõ; reference corpus pass theo phạm vi công bố; không tuyên bố compatibility ngoài phạm vi.

## Roadmap sau đó

1. Submissions + Repeat + Media storage.
2. Offline/OpenRosa/KoboCollect.
3. Reports + PostGIS Maps + Celery Exports.
4. Webhooks + Audit/Admin operations.
5. AI processing tùy chọn.
6. Billing/SSO enterprise sau cùng.

---

# CHƯƠNG 14 — FINAL CONCLUSION

Munashi Toolbox đã vượt qua giai đoạn frontend prototype thuần túy: hệ thống có backend và dữ liệu thật cho Authentication, Organizations, Projects, Collaborators, Ownership, Form Assets/Versions và Audit. SQLite development database hoạt động, migrations đồng bộ, health/schema endpoints phản hồi và protected endpoints áp dụng authentication boundary.

Tuy vậy, sản phẩm chưa phải phần mềm khảo sát production. Chuỗi giá trị cốt lõi “deploy form -> thu thập submission/media -> offline sync -> lưu server -> report/map/export” chưa tồn tại end-to-end. Submissions, media, OpenRosa, reports, exports, webhooks và AI vẫn mock hoặc chưa triển khai. Khả năng Kobo chỉ dừng ở giao diện và một tập con biểu thức; chưa có XForm/Enketo/OpenRosa/KoboCollect/API v2 compatibility.

Bước đúng tiếp theo không phải làm thêm UI. Cần hoàn thiện ba phần đang dở: Security, Org/Project RBAC, và Form Asset/Versioning kèm PoC engine chuẩn. Sau khi ba nền tảng này có backend tests và real E2E, ưu tiên tuyệt đối phải chuyển sang Submission/Media/Offline để Munashi có thể thu thập và lưu dữ liệu thực tế.

---

# POST-AUDIT DEVELOPMENT — BATCH 01

## 1. Thông tin thực hiện

- Ngày: 01/11/2026.
- HEAD khi bắt đầu: `b0f3844`.
- Có hai commit đồng thời xuất hiện trong quá trình triển khai và được bảo toàn: `8ddd6c3`, `e719b1c`.
- HEAD code Batch 01 sau triển khai: `3ecc30f`.
- Database backup trước migration: `%TEMP%\munashi-batch01-backup\db-before-batch01.sqlite3`.

## 2. Công việc hoàn thành

- Thêm pytest/pytest-django isolated test foundation, coverage và strict discovery.
- Pin runtime đã kiểm chứng trong `requirements.txt` và `.python-version`.
- Áp dụng migrations an toàn cho password-reset token và form checksum/version uniqueness.
- Loại bỏ silent mock fallback của real Form API adapter.
- Giảm OpenAPI từ 180 errors xuống 0 errors; còn 4 operation-ID collision warnings.

## 3. Module 01 — Authentication & Security

- Password reset dùng raw token ngẫu nhiên chỉ trả qua email development; database chỉ lưu SHA-256 digest.
- Token có hạn 30 phút, dùng một lần, transaction-safe, chống replay và vô hiệu hóa token còn lại sau reset.
- Forgot-password giữ generic response, không tiết lộ email tồn tại.
- MFA login không cấp refresh/full session nếu chỉ có mật khẩu.
- API token ownership/revoke được kiểm thử negative.
- Production `DEBUG=false` bắt buộc có `SECRET_KEY`; JWT chỉ nhận Bearer header.
- Refresh token frontend được chuyển khỏi LocalStorage sang memory-only storage. Đây là cải thiện chống XSS nhưng session recovery qua reload cần thiết kế HttpOnly cookie ở batch hardening tiếp theo.

## 4. Module 02 — Organizations & Projects RBAC

- Thêm project permission policy tập trung: owner, org admin, project admin/editor/enumerator/viewer.
- Project queryset chỉ trả project nhìn thấy bởi owner, collaborator hoặc org member.
- Detail/edit/delete/clone/trash/collaborator/ownership/form/deploy đều kiểm tra quyền trên object.
- Cross-tenant read và form edit có negative tests.
- Viewer chỉ đọc; editor/admin không được tự transfer ownership nếu không phải owner.
- Audit log mặc định chỉ trả event của chính user; superuser mới xem toàn bộ.
- Việc tạo project với organization ID không thuộc user không còn tin client; server chọn membership hợp lệ.

Vẫn còn: Organization views cũ cần test sâu hơn cho last-owner protection, invitation cancellation/duplicate rules và concurrency. `User.organization_id` chưa được xóa vì cần migration dữ liệu riêng có kiểm chứng.

## 5. Module 03 — Form Asset/Versioning & Form Engine PoC

- Published snapshot lưu độc lập và giữ nguyên khi draft thay đổi.
- Mỗi version có SHA-256 checksum canonical.
- Unique constraint `(form_asset, version_tag)`; duplicate deploy trả HTTP 409.
- Deploy chạy trong transaction; version history endpoint được bổ sung.
- PoC pyxform 4.5.0 chuyển XLSForm tham chiếu sang XForm thành công.
- Corpus PoC hiện bao phủ: text, integer/decimal, select one/multiple, required, constraint, relevant, calculation, `selected()`, AND, group, repeat, cascading/choice filter, multilingual, date/time, GPS và media.

Quyết định kiến trúc sơ bộ: **Option C** — giữ custom renderer cho hành vi đã kiểm chứng, dùng pyxform tạo XForm canonical, và tích hợp XForms runtime chuẩn cho compatibility/offline path. Không mở rộng custom XPath evaluator trước reference tests. ODK Validate bị BLOCKED do thiếu Java; Enketo Validate bị BLOCKED do thiếu external validator package, nên chưa tuyên bố Kobo compatibility đầy đủ.

## 6. Database changes

- `munashi_password_reset_tokens`: user FK, unique hash, expiry, consumed timestamp.
- `munashi_form_asset_versions.schema_checksum`.
- Unique form/version-tag constraint.
- Migration `authentication.0002` và `projects.0002` áp dụng thành công; không reset/xóa dữ liệu.

## 7. API changes

- Secure implementation cho `POST /api/v1/auth/forgot-password/` và `/reset-password/`.
- `GET /api/v1/projects/{id}/form/versions/`.
- Object-level authorization áp dụng cho toàn bộ Project/Form routes hiện có.
- OpenAPI generation: 0 errors, còn 4 warnings do operation-ID collisions.

## 8. Frontend integration

- Refresh token không còn nằm trong LocalStorage.
- Real Form adapter không fallback ngầm sang mock khi API lỗi.
- Mock mode vẫn giữ nguyên qua `VITE_USE_MOCK=true`.
- Frontend production build pass; bundle chính khoảng 2.0 MB và cần code splitting ở batch tối ưu sau.

## 9. Test results

| Nhóm | Kết quả | Phân loại |
|---|---:|---|
| Backend pytest | 16/16 pass | isolated API/DB/security/permission/compatibility |
| Coverage | 64% tổng backend apps | coverage baseline |
| Django check | pass | backend configuration |
| Migration check/plan | no drift/no pending | database |
| OpenAPI validate | 0 errors, 4 warnings | contract |
| Frontend build | pass | TypeScript/Vite regression |
| Frontend lint | pass with existing warnings | quality debt |
| PostgreSQL/PostGIS | BLOCKED | Docker daemon unavailable |
| ODK Validate | BLOCKED | Java missing |
| Enketo Validate | BLOCKED | external validator missing |

## 10. Security findings

Đã xử lý: insecure reset flow, token replay, unauthenticated object-ID trust ở Project/Form, cross-tenant Project access, audit visibility, production secret fallback, refresh token LocalStorage và silent mock fallback.

Chưa đóng hoàn toàn: HttpOnly refresh-cookie/CSRF lifecycle, brute-force login throttle chuyên biệt, last-owner protection ở Organization, concurrent ownership transfer, API-token authentication backend, invitation email/cancellation rules và full OpenAPI request/response schemas.

## 11. Acceptance status

- Module 01: **PARTIAL ACCEPTANCE** — reset/MFA boundary/token ownership tests pass; cookie session recovery và dedicated rate-limit/security E2E còn lại.
- Module 02: **PARTIAL ACCEPTANCE** — project tenant isolation pass; Organization invitation/last-owner/concurrency chưa hoàn thiện.
- Module 03: **PoC ACCEPTED WITH BLOCKERS** — immutable snapshots/checksum/pyxform conversion pass; Java/Enketo validation và frontend import endpoint còn thiếu.
- Batch 01 tổng thể: **PARTIAL, không production-ready**. Không còn lỗi Critical đã biết trong phần reset/project isolation vừa sửa, nhưng còn High trong Organization edge cases/session architecture.

## 12. Next Batch recommendation

Chưa tự động bắt đầu Batch 02. Trước Real Survey Data Pipeline cần một hardening increment ngắn để hoàn thiện HttpOnly refresh flow, Organization last-owner/invitation rules, OpenAPI operation IDs và validators ngoài. Sau đó Batch 02 gồm Submission Backend/API, Repeat/Revisions/Media và real Field Collection theo luồng `Deploy -> Fill -> Submit -> DB -> View`.
