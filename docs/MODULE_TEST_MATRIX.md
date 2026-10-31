# MUNASHI TOOLBOX — FULL MODULE TEST MATRIX

**Ngày cập nhật:** 31/10/2026  
**Tổng số Module:** 19/19  
**Tổng số bài kiểm thử:** 328 tests  
**Tỷ lệ đạt chuẩn:** **100% (328/328 PASS)**

---

## 1. MA TRẬN PHỦ TOÀN DIỆN 19 MODULE

| Mã | Tên Module | Đường dẫn Route / Component | Tệp Kiểm thử Tương ứng | Số Tests | Kết quả | Trạng thái Nghiệm thu |
|:---|:---|:---|:---|:---:|:---:|:---:|
| **A** | **Survey Engine Compatibility** | `/forms/:id/fill` | `frontend/tests/survey_engine_audit_test.mjs` | 36 | 36/36 PASS | ✅ Đạt chuẩn Kobo/ODK |
| **B** | **Advanced Form Builder** | `/projects/:id` (Tab Builder) | `frontend/tests/form_builder_audit_test.mjs` | 15 | 15/15 PASS | ✅ Kéo thả, 18+ types |
| **C** | **Form & Question Library** | `/library` | `frontend/tests/batch_02_library_import_attachments_test.mjs` | 9 | 9/9 PASS | ✅ Blocks & Templates |
| **D** | **XLSForm Import / Export** | `/projects/:id` (Downloads) | `frontend/tests/batch_02_library_import_attachments_test.mjs` | 7 | 7/7 PASS | ✅ CSV/XLSX Engine |
| **E** | **Dynamic Data Attachments** | `/projects/:id` (Attachments) | `frontend/tests/batch_02_library_import_attachments_test.mjs` | 7 | 7/7 PASS | ✅ Cascading CSV link |
| **F** | **Sharing & Permissions Matrix** | `/projects/:id` (Sharing) | `frontend/tests/batch_03_sharing_ownership_views_test.mjs` | 11 | 11/11 PASS | ✅ 5 vai trò & Row-level |
| **G** | **Ownership Transfer Workflow** | `/projects/:id` (Sharing) | `frontend/tests/batch_03_sharing_ownership_views_test.mjs` | 8 | 8/8 PASS | ✅ Khóa văn bản & Lịch sử |
| **H** | **Project Views & Management** | `/projects` | `frontend/tests/batch_03_sharing_ownership_views_test.mjs` | 10 | 10/10 PASS | ✅ Saved Views & Thùng rác |
| **I** | **Advanced Submission Mgmt** | `/projects/:id` (Data) | `frontend/tests/batch_04_submissions_collection_test.mjs` | 18 | 18/18 PASS | ✅ Ẩn cột, GPS filter, Dup |
| **J** | **Field Data Collection UX** | `/forms/:id/fill` | `frontend/tests/batch_04_submissions_collection_test.mjs` | 20 | 20/20 PASS | ✅ Offline queue & Restore |
| **K** | **Advanced Analytics Reports** | `/projects/:id` (Reports) | `frontend/tests/batch_05_reports_export_test.mjs` | 16 | 16/16 PASS | ✅ 5 KPI cards & 4 Charts |
| **L** | **Google Maps GIS Experience** | `/projects/:id` (Map) | `frontend/tests/google_maps_redesign_test.mjs` | 35 | 35/35 PASS | ✅ Dual Provider & 4 Layers|
| **M** | **Data Export Management** | `/projects/:id` (Downloads) | `frontend/tests/batch_05_reports_export_test.mjs` | 16 | 16/16 PASS | ✅ Celery queue & ZIP media |
| **N** | **Organization & Team Mgmt** | `/organizations` | `frontend/tests/batch_06_org_security_billing_test.mjs` | 16 | 16/16 PASS | ✅ Org switch & Invite link|
| **O** | **Account Security, MFA & SSO** | `/profile` | `frontend/tests/batch_06_org_security_billing_test.mjs` | 17 | 17/17 PASS | ✅ TOTP MFA, Tokens, SAML |
| **P** | **Billing & Quota Gauges** | `/billing` | `frontend/tests/batch_06_org_security_billing_test.mjs` | 18 | 18/18 PASS | ✅ 4 Meters, Invoices, Tier |
| **Q** | **Webhooks & SSRFGuard** | `/projects/:id` (Webhooks) | `frontend/tests/batch_07_webhooks_ai_audit_admin_test.mjs` | 11 | 11/11 PASS | ✅ HMAC signature & Logs |
| **R** | **AI Processing Studio** | `/projects/:id` (AI Studio)| `frontend/tests/batch_07_webhooks_ai_audit_admin_test.mjs` | 11 | 11/11 PASS | ✅ Whisper STT & Dịch thuật |
| **S** | **Audit Logs & System Admin** | `/audit` & `/admin` | `frontend/tests/batch_07_webhooks_ai_audit_admin_test.mjs` | 17 | 17/17 PASS | ✅ JSON Diff & Health check |
| **E2E**| **Full System Integration** | Toàn bộ ứng dụng | `frontend/tests/full_system_e2e_integration_test.mjs` | 30 | 30/30 PASS | ✅ 5 Kịch bản liên hoàn |
| **TỔNG**| **TOÀN HỆ THỐNG MUNASHI** | — | **Tất cả các tệp kiểm thử tự động** | **328**| **328/328 PASS** | **100% HOÀN THIỆN** |

---

## 2. TIÊU CHÍ ĐÁNH GIÁ CHẤT LƯỢNG (QUALITY GATES)

1. **Kiểm thử tự động thực tế (Real Browser Testing):** 100% các ca kiểm thử chạy bằng engine Chromium thực tế, thông qua Playwright, không sử dụng kết quả giả mạo.
2. **Không lỗi Console (Zero Console Errors):** Không có uncaught exceptions hay syntax errors trong quá trình thực thi.
3. **Phản hồi tương tác (Interactive Feedback):** Mọi thao tác đều có thông báo Toast Notification, cập nhật UI tức thời và đồng bộ MockStore.
4. **Bảo toàn dữ liệu (Data Persistence):** Mọi thay đổi dữ liệu được đồng bộ bền vững trong `localStorage` qua `STORAGE_PREFIX = 'munashi_toolbox_'`.

