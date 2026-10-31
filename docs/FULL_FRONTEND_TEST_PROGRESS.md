# MUNASHI TOOLBOX — FULL FRONTEND TEST PROGRESS REGISTRY

> **Bảng theo dõi Tiến độ Kiểm thử Toàn diện, Phát hiện Lỗi & Nghiệm thu E2E (19 Modules / 7 Batches)**  
> **Cập nhật:** 31/10/2026 — Bắt đầu Đợt Kiểm toán Toàn diện  
> **Quy tắc:** Chỉ ghi `PASS` khi có bài kiểm thử thực tế trên Playwright, không giả mạo kết quả, phát hiện lỗi là sửa ngay và commit từng đợt.

---

## 1. TIẾN ĐỘ THEO TỪNG ĐỢT (BATCH 01 -> BATCH 07)

| Batch | Module | Phạm vi Chức năng | Số Tests | Passed | Failed | Blocked | Trạng thái |
|---|---|---|:---:|:---:|:---:|:---:|:---:|
| **Batch 01** | **Module A: Survey Engine Compatibility** | 20 XLSForm Types, XPath Expressions, Calculations, Cascading, Multi-level Skip Logic, Repeat Groups | 36 | 36 | 0 | 0 | **PASSED** |
| **Batch 01** | **Module B: Advanced Form Builder** | 21 Builders Features, Choices Editor, Skip Logic Editor, Deploy UI, Version History, Live Preview | 15 | 15 | 0 | 0 | **PASSED** |
| **Batch 02** | **Module C: Form & Question Library** | Templates, Question Blocks, Collections CRUD, Clone to Project, Insert Block | 8 | 8 | 0 | 0 | **PASSED** |
| **Batch 02** | **Module D: XLSForm Import / Export** | XLSForm Parser/Validator, Replace/Append Modes, XLSX/XML/JSON Exports | 6 | 6 | 0 | 0 | **PASSED** |
| **Batch 02** | **Module E: Dynamic Data Attachments** | Linked Projects, pulldata() Lookup Simulator, Live Sync, Media Upload/Delete | 9 | 9 | 0 | 0 | **PASSED** |
| **Batch 03** | **Module F: Sharing & Permissions** | Collaborators, Permission Matrix, Row-level & Conditional Permissions, Public Link | 8 | 0 | 0 | 0 | **IN PROGRESS** |
| **Batch 03** | **Module G: Ownership Transfer** | Transfer Ownership Modal, Security Warnings, Password Confirmation, Audit Trail | 5 | 0 | 0 | 0 | **IN PROGRESS** |
| **Batch 03** | **Module H: Project Views & Management** | Project Views, Saved Filters, Archive/Restore, Trash Bin, Bulk Actions | 8 | 0 | 0 | 0 | **IN PROGRESS** |
| **Batch 04** | **Module I: Advanced Submission Management** | Data Table, Column Selector, Multi-filter, Media Viewer, Bulk Review, Edit Record | 12 | 0 | 0 | 0 | **PENDING** |
| **Batch 04** | **Module J: Field Data Collection UX** | Step-by-Step, Full Form, Auto-save Draft, Offline Queue UI, GPS/Camera/Audio | 10 | 0 | 0 | 0 | **PENDING** |
| **Batch 05** | **Module K: Advanced Reports** | Summary Metrics, Status/Crop/Water Charts, Cross-tab Filters, Dynamic Chart Update | 8 | 0 | 0 | 0 | **PENDING** |
| **Batch 05** | **Module L: Advanced GIS Map** | Google Maps Experience, CARTO Voyager Fallback, Clustering, 4 Layers, Directions | 35 | 35 | 0 | 0 | **PASSED** |
| **Batch 05** | **Module M: Data Export Management** | Multi-format Export (XLSX, CSV, GeoJSON), Celery Queue Simulation, File Downloads | 6 | 0 | 0 | 0 | **PENDING** |
| **Batch 06** | **Module N: Organization Management** | Multi-org Switcher, Member Roles, Invite Links, Org Settings & Quotas | 8 | 0 | 0 | 0 | **PENDING** |
| **Batch 06** | **Module O: Account Security & SSO Settings**| Profile Edit, Password Change, MFA Simulation, API Tokens, SSO Configuration | 8 | 0 | 0 | 0 | **PENDING** |
| **Batch 06** | **Module P: Billing & Usage** | Plan Quotas, Storage/Submission Limit Gauges, Plan Upgrade Modal, Billing History | 6 | 0 | 0 | 0 | **PENDING** |
| **Batch 07** | **Module Q: Webhook & Integrations** | Webhook CRUD, SSRF Security Guard, Event Subscriptions, Delivery Payload History | 7 | 0 | 0 | 0 | **PENDING** |
| **Batch 07** | **Module R: AI Processing Studio** | Audio Whisper STT Transcription, English Translation, Quality Confidence, Review | 6 | 0 | 0 | 0 | **PENDING** |
| **Batch 07** | **Module S: Audit & Administration** | System Audit Logs, JSON Diff Viewer, Server System Metrics, Service Health | 6 | 0 | 0 | 0 | **PENDING** |

---

## 2. KỊCH BẢN TÍCH HỢP TOÀN HỆ THỐNG (FULL E2E SCENARIOS)

| Kịch bản E2E | Phạm vi Luồng Nghiệp vụ | Số Bước | Trạng thái |
|---|---|:---:|:---:|
| **E2E-01** | **Complete Survey Workflow:** Login &rarr; Create Project &rarr; Build 10+ Question Types &rarr; Add Skip Logic &rarr; Deploy &rarr; Public Survey Fill &rarr; Draft/Restore &rarr; Submit &rarr; Submissions Table &rarr; Validate Status &rarr; Reports &rarr; Map View &rarr; Export | 37 | **PENDING** |
| **E2E-02** | **Library Workflow:** Create Library Block &rarr; Save &rarr; Open Form Builder &rarr; Import Block &rarr; Preview &rarr; Verify unified schema | 8 | **PENDING** |
| **E2E-03** | **Project Permission Workflow:** Add Collaborator &rarr; Assign Role &rarr; Row-level Permission &rarr; Mock Role Switch &rarr; Transfer Ownership | 10 | **PENDING** |
| **E2E-04** | **Data & GIS Workflow:** New GPS Submission &rarr; Submissions Table &rarr; Open Map &rarr; InfoWindow &rarr; Directions Link &rarr; Change Status &rarr; Verify Pin Color Sync | 14 | **PENDING** |
| **E2E-05** | **Data Persistence & Resilience:** Create entity &rarr; Full Page Reload &rarr; Route Change &rarr; Verify LocalStorage survival &rarr; Update & Delete | 10 | **PENDING** |

---

## 3. NHẬT KÝ BATCH VÀ LỖI ĐÃ SỬA (DEFECT LOG)

*Sẽ được cập nhật sau mỗi đợt kiểm thử và sửa lỗi thực tế.*
