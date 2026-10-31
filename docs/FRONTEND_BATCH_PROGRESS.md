# MUNASHI TOOLBOX — FRONTEND BATCH PROGRESS REGISTRY

> **Tiến độ Triển khai Tăng tốc Frontend theo Đợt (Multi-Module Batches)**  
> **Trạng thái cập nhật:** 31/10/2026 — Đợt 01 Khởi động  
> **Quy tắc:** Chỉ đánh dấu `COMPLETED` khi đã vượt qua 100% kiểm thử thực tế và có mã commit Git.  

---

## 1. BẢNG TIẾN ĐỘ THEO ĐỢT TRIỂN KHAI

| Batch | Module | UI | Interaction | Mock Service | Testing | Status | Ghi chú & Liên kết |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **ĐỢT 01** | **Module A: Survey Engine Compatibility** | ✅ | ✅ | ✅ | ✅ | **COMPLETED** | 20/20 Question types, XPath evaluator, 36/36 tests PASS (Commit `1f6a05a`) |
| **ĐỢT 01** | **Module B: Advanced Form Builder** | ✅ | ✅ | ✅ | ✅ | **COMPLETED** | 21 tính năng: Choices editor, Skip logic editor, Version history snapshots, Form deploy, Live preview, Unified data schema, 15/15 tests PASS |
| **ĐỢT 02** | **Module C: Form Library** | ✅ | ✅ | ✅ | ✅ | **COMPLETED** | Thư viện mẫu câu hỏi, Collections CRUD, clone template thành dự án, chèn vào Form Builder |
| **ĐỢT 02** | **Module D: XLSForm Import / Export UI** | ✅ | ✅ | ✅ | ✅ | **COMPLETED** | Trình nạp XLSForm (replace/append), nạp mẫu, xuất XML/XLSX/JSON đa định dạng |
| **ĐỢT 02** | **Module E: Dynamic Data Attachments UI** | ✅ | ✅ | ✅ | ✅ | **COMPLETED** | Tab Dữ liệu Đính kèm, liên kết dự án nguồn, pulldata() lookup simulator, live sync, media upload |
| **ĐỢT 03** | **Module F: Advanced Sharing & Permissions** | 🔄 | 🔄 | 🔄 | 🔄 | **IN PROGRESS** | Ma trận phân quyền chi tiết (View, Edit, Submit, Validate, Row-level) |
| **ĐỢT 03** | **Module G: Project Ownership Transfer** | 🔄 | 🔄 | 🔄 | 🔄 | **IN PROGRESS** | Chuyển giao quyền sở hữu dự án, xác nhận mật khẩu & cảnh báo bảo mật |
| **ĐỢT 03** | **Module H: Project Views & Management** | 🔄 | 🔄 | 🔄 | 🔄 | **IN PROGRESS** | Bộ lọc đã lưu, sắp xếp, lưu trữ (Archive) và thùng rác (Trash Bin) |
| **ĐỢT 04** | **Module I: Advanced Submission Management**| ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Data table nâng cao, bộ lọc đa cột, xem tệp đính kèm, sửa bản ghi |
| **ĐỢT 04** | **Module J: Field Data Collection UX** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Hàng đợi nộp bài offline, quản lý trạng thái đồng bộ, retry queue |
| **ĐỢT 05** | **Module K: Advanced Reports** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Báo cáo trực quan hóa, biểu đồ phân tích tùy chỉnh, bộ lọc báo cáo |
| **ĐỢT 05** | **Module L: Advanced GIS Map (Google Maps Experience)** | ✅ | ✅ | ✅ | ✅ | **COMPLETED** | Google Maps Experience Redesign: Dual Provider (Google Maps + CARTO), 4 lớp (Roadmap, Satellite, Hybrid, Terrain), gom cụm động (Clustering), InfoWindow, chỉ đường, KPI ribbon, 35/35 tests PASS |
| **ĐỢT 05** | **Module M: Data Export Management** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Xuất dữ liệu đa định dạng (XLSX, CSV, GeoJSON, KML) kèm tiến trình |
| **ĐỢT 06** | **Module N: Organization Management** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Quản trị tổ chức, lời mời thành viên, phân quyền nhóm & tài nguyên |
| **ĐỢT 06** | **Module O: Account Security & SSO Settings**| ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Cài đặt bảo mật MFA, API Tokens, quản lý phiên và cấu hình SSO/SAML |
| **ĐỢT 06** | **Module P: Billing & Usage** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Quản lý gói cước, định mức lưu trữ/bản ghi, lịch sử thanh toán |
| **ĐỢT 07** | **Module Q: Webhook & Integrations** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Cấu hình webhook, lịch sử phân phối payload, retry delivery |
| **ĐỢT 07** | **Module R: AI Processing Studio** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Phiên âm âm thanh, dịch thuật và phân tích định tính văn bản |
| **ĐỢT 07** | **Module S: Audit & Administration** | ⏳ | ⏳ | ⏳ | ⏳ | **NOT STARTED** | Nhật ký kiểm toán audit logs, giám sát tài nguyên máy chủ |

---

## 2. QUY ƯỚC TRẠNG THÁI (STATUS DEFINITIONS)

- **`NOT STARTED`**: Chưa tiến hành viết mã.
- **`IN PROGRESS`**: Đang triển khai giao diện, mock adapter và tương tác.
- **`TESTING`**: Đang chạy chuỗi kiểm thử tự động (Playwright / Unit Tests).
- **`COMPLETED`**: 100% chức năng tương tác được, kiểm thử tự động PASS, không có console error, đã commit mã nguồn.
- **`BLOCKED`**: Bị tắc nghẽn do phụ thuộc kỹ thuật chưa giải quyết.
