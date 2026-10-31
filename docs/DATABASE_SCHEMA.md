# MUNASHI TOOLBOX — DATABASE SCHEMA SPECIFICATION
# KIẾN TRÚC CƠ SỞ DỮ LIỆU SẢN XUẤT (POSTGRESQL / SQLITE DUAL-ENGINE)

## I. MÔ TẢ TỔNG QUAN
Cơ sở dữ liệu Munashi Toolbox được thiết kế theo mô hình quan hệ chuẩn hóa (3NF) với hỗ trợ JSONField linh hoạt cho các thuộc tính động và schema biểu mẫu khảo sát tương thích KoboToolbox / Enketo.

---

## II. DANH MỤC BẢNG DỮ LIỆU ĐÃ TRIỂN KHAI (ĐỢT 01)

### 1. Bảng `munashi_users` (Model: `apps.authentication.User`)
Quản lý danh tính người dùng, mật khẩu đã hash, trạng thái xác thực 2 lớp (MFA/TOTP).

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Khóa chính dạng tiền tố `usr-<uuid12>` |
| `email` | VARCHAR(254) | UNIQUE, NOT NULL, INDEX | Địa chỉ email người dùng (chuẩn hóa chữ thường) |
| `password` | VARCHAR(128) | NOT NULL | Mật khẩu hash bằng thuật toán PBKDF2/SHA256 |
| `full_name` | VARCHAR(255) | NOT NULL | Họ và tên hiển thị |
| `role` | VARCHAR(32) | NOT NULL, DEFAULT='researcher' | Vai trò: `admin`, `manager`, `researcher`, `data_collector`, `viewer` |
| `phone` | VARCHAR(32) | BLANK=TRUE | Số điện thoại liên hệ |
| `language` | VARCHAR(10) | DEFAULT='vi' | Ngôn ngữ giao diện người dùng |
| `avatar_url` | VARCHAR(200) | BLANK=TRUE | URL ảnh đại diện |
| `organization_id` | VARCHAR(64) | NULL=TRUE | ID tổ chức đang kích hoạt |
| `is_active` | BOOLEAN | DEFAULT=TRUE | Trạng thái kích hoạt tài khoản |
| `is_staff` | BOOLEAN | DEFAULT=FALSE | Quyền truy cập trang quản trị Django |
| `is_superuser` | BOOLEAN | DEFAULT=FALSE | Quyền quản trị tối cao |
| `is_mfa_enabled` | BOOLEAN | DEFAULT=FALSE | Trạng thái kích hoạt TOTP 2FA |
| `mfa_secret` | VARCHAR(64) | BLANK=TRUE | Chuỗi base32 bí mật tạo mã TOTP |
| `mfa_backup_codes` | JSON | BLANK=TRUE, DEFAULT=[] | Danh sách mã dự phòng 1 lần đã hash |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm khởi tạo |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW | Thời điểm cập nhật cuối |

### 2. Bảng `munashi_api_tokens` (Model: `apps.authentication.ApiToken`)
Quản lý các API token cấp cho người dùng phục vụ tích hợp script, CLI hoặc QGIS.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | ID định danh token `tok-<uuid12>` |
| `user_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE CASCADE | Chủ sở hữu token |
| `name` | VARCHAR(128) | NOT NULL | Tên mô tả mục đích sử dụng |
| `token_hash` | VARCHAR(64) | NOT NULL, INDEX | Mã băm SHA-256 của token bí mật |
| `token_prefix` | VARCHAR(16) | NOT NULL | Tiền tố nhận diện (ví dụ `msh_tok_abc123`) |
| `expires_at` | TIMESTAMP WITH TIME ZONE | NULL=TRUE | Thời điểm hết hạn |
| `last_used_at` | TIMESTAMP WITH TIME ZONE | NULL=TRUE | Thời điểm sử dụng gần nhất |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm khởi tạo |

### 3. Bảng `munashi_organizations` (Model: `apps.organizations.Organization`)
Quản lý các không gian tổ chức nghiên cứu và dữ liệu độc lập.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh tổ chức `org-<uuid12>` |
| `name` | VARCHAR(255) | NOT NULL | Tên đầy đủ của tổ chức |
| `description` | TEXT | BLANK=TRUE | Mô tả phạm vi hoạt động |
| `owner_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE CASCADE | Chủ sở hữu tổ chức |
| `plan` | VARCHAR(32) | DEFAULT='pro' | Gói dịch vụ: `free`, `pro`, `enterprise` |
| `billing_cycle` | VARCHAR(16) | DEFAULT='monthly' | Chu kỳ thanh toán: `monthly`, `yearly` |
| `quota_alert_threshold` | INTEGER | DEFAULT=80 | Ngưỡng cảnh báo hạn mức (phần trăm) |
| `settings` | JSON | BLANK=TRUE, DEFAULT={} | Cấu hình SAML/SSO và chính sách tổ chức |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm thành lập |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW | Thời điểm cập nhật cuối |

### 4. Bảng `munashi_org_members` (Model: `apps.organizations.OrganizationMember`)
Quản lý thành viên và quyền hạn trong từng tổ chức (RBAC).

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh thành viên `mem-<uuid12>` |
| `organization_id` | VARCHAR(64) | FOREIGN KEY (`munashi_organizations.id`) ON DELETE CASCADE | Tổ chức tham gia |
| `user_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE CASCADE | Người dùng tham gia |
| `role` | VARCHAR(32) | NOT NULL, DEFAULT='member' | Quyền hạn: `owner`, `admin`, `member`, `viewer` |
| `joined_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm gia nhập |

*Ràng buộc duy nhất:* `UNIQUE(organization_id, user_id)`.

### 5. Bảng `munashi_org_invitations` (Model: `apps.organizations.OrganizationInvitation`)
Quản lý lời mời tham gia tổ chức qua email và token bảo mật.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh lời mời `inv-<uuid12>` |
| `organization_id` | VARCHAR(64) | FOREIGN KEY (`munashi_organizations.id`) ON DELETE CASCADE | Tổ chức mời |
| `email` | VARCHAR(254) | NOT NULL | Email người được mời |
| `role` | VARCHAR(32) | NOT NULL, DEFAULT='member' | Vai trò khi tham gia |
| `token` | VARCHAR(64) | UNIQUE, NOT NULL | Mã token ngẫu nhiên bảo mật cao |
| `invited_by_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE SET_NULL | Người gửi lời mời |
| `status` | VARCHAR(16) | DEFAULT='pending' | Trạng thái: `pending`, `accepted`, `revoked` |
| `expires_at` | TIMESTAMP WITH TIME ZONE | NOT NULL | Thời điểm hết hạn lời mời |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm gửi |

### 6. Bảng `munashi_audit_events` (Model: `apps.audit.AuditEvent`)
Ghi nhật ký kiểm toán không thể thay đổi đối với toàn bộ các thao tác nhạy cảm.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh sự kiện `aud-<uuid12>` |
| `user_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE SET_NULL | Người thực hiện hành động |
| `user_name` | VARCHAR(255) | NOT NULL, DEFAULT='Hệ thống' | Tên lưu vết của người dùng |
| `action` | VARCHAR(64) | NOT NULL, INDEX | Hành động: `LOGIN`, `LOGOUT`, `CREATE_ORGANIZATION`, `INVITE_MEMBER`, v.v. |
| `resource_type` | VARCHAR(64) | NOT NULL, INDEX | Loại tài nguyên: `User`, `Organization`, `Project`, v.v. |
| `resource_id` | VARCHAR(64) | BLANK=TRUE | ID của tài nguyên bị thao tác |
| `resource_name` | VARCHAR(255) | BLANK=TRUE | Tên hoặc mô tả ngắn của tài nguyên |
| `ip_address` | INET / VARCHAR(45) | NULL=TRUE | Địa chỉ IP của client |
| `user_agent` | TEXT | BLANK=TRUE | Thông tin trình duyệt/thiết bị |
| `changes` | JSON | BLANK=TRUE, DEFAULT={} | Chi tiết mutation dữ liệu trước và sau |
| `timestamp` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD, INDEX | Thời điểm phát sinh sự kiện |

### 7. Bảng `munashi_projects` (Model: `apps.projects.Project`)
Quản lý các dự án nghiên cứu khảo sát, lĩnh vực hoạt động và trạng thái vòng đời.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh dự án `prj-<uuid12>` |
| `title` | VARCHAR(255) | NOT NULL | Tên dự án khảo sát |
| `description` | TEXT | BLANK=TRUE | Mô tả phạm vi và mục tiêu |
| `sector` | VARCHAR(64) | DEFAULT='agriculture' | Lĩnh vực hoạt động (nông nghiệp, lâm nghiệp, y tế, môi trường...) |
| `status` | VARCHAR(32) | DEFAULT='draft' | Trạng thái: `draft`, `deployed`, `archived`, `closed` |
| `organization_id` | VARCHAR(64) | FOREIGN KEY (`munashi_organizations.id`) ON DELETE CASCADE | Tổ chức chủ quản |
| `owner_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE CASCADE | Chủ sở hữu dự án |
| `is_trashed` | BOOLEAN | DEFAULT=FALSE | Đánh dấu xóa tạm thời (Thùng rác) |
| `trashed_at` | TIMESTAMP WITH TIME ZONE | NULL=TRUE | Thời điểm xóa vào thùng rác |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm khởi tạo |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW | Thời điểm cập nhật cuối |

### 8. Bảng `munashi_project_collaborators` (Model: `apps.projects.ProjectCollaborator`)
Quản lý cộng tác viên dự án với quyền hạn cấp hàng (row-level permissions).

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh cộng tác `col-<uuid12>` |
| `project_id` | VARCHAR(64) | FOREIGN KEY (`munashi_projects.id`) ON DELETE CASCADE | Dự án |
| `user_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE CASCADE | Người dùng được chia sẻ |
| `role` | VARCHAR(32) | NOT NULL, DEFAULT='editor' | Vai trò: `admin`, `editor`, `enumerator`, `viewer` |
| `row_level` | BOOLEAN | DEFAULT=FALSE | Bật phân quyền theo hàng dữ liệu |
| `added_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm gán quyền |

*Ràng buộc duy nhất:* `UNIQUE(project_id, user_id)`.

### 9. Bảng `munashi_ownership_transfers` (Model: `apps.projects.OwnershipTransferRecord`)
Ghi nhật ký chuyển giao quyền sở hữu dự án khảo sát.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh chuyển giao `trf-<uuid12>` |
| `project_id` | VARCHAR(64) | FOREIGN KEY (`munashi_projects.id`) ON DELETE CASCADE | Dự án được chuyển nhượng |
| `previous_owner_id`| VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE SET_NULL | Chủ sở hữu tiền nhiệm |
| `new_owner_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE CASCADE | Chủ sở hữu mới |
| `reason` | TEXT | BLANK=TRUE | Lý do chuyển giao |
| `transferred_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm giao dịch hoàn tất |

### 10. Bảng `munashi_form_assets` (Model: `apps.projects.FormAsset`)
Quản lý biểu mẫu khảo sát, cấu trúc câu hỏi JSON schema và trạng thái triển khai.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh biểu mẫu `frm-<uuid12>` |
| `project_id` | VARCHAR(64) | ONE-TO-ONE (`munashi_projects.id`) ON DELETE CASCADE | Dự án liên kết duy nhất |
| `title` | VARCHAR(255) | NOT NULL | Tên hiển thị của biểu mẫu |
| `schema_data` | JSON | NOT NULL, DEFAULT={} | Cấu trúc câu hỏi, điều kiện hiển thị, tính toán |
| `version` | VARCHAR(32) | DEFAULT='v1.0' | Phiên bản hiện hành |
| `is_deployed` | BOOLEAN | DEFAULT=FALSE | Trạng thái đã triển khai thu thập |
| `deployed_at` | TIMESTAMP WITH TIME ZONE | NULL=TRUE | Thời điểm triển khai |
| `deployed_version` | VARCHAR(32) | BLANK=TRUE | Thẻ phiên bản triển khai cố định |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm tạo |
| `updated_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW | Thời điểm cập nhật cuối |

### 11. Bảng `munashi_form_asset_versions` (Model: `apps.projects.FormAssetVersion`)
Lưu trữ các bản chụp (immutable snapshots) lịch sử phiên bản biểu mẫu khi được triển khai.

| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | VARCHAR(64) | PRIMARY KEY | Định danh snapshot `ver-<uuid12>` |
| `form_asset_id` | VARCHAR(64) | FOREIGN KEY (`munashi_form_assets.id`) ON DELETE CASCADE | Biểu mẫu gốc |
| `version_tag` | VARCHAR(32) | NOT NULL | Thẻ phiên bản (vd: `v1.0`, `v2.1`) |
| `schema_snapshot` | JSON | NOT NULL | Bản sao toàn vẹn schema tại thời điểm triển khai |
| `notes` | TEXT | BLANK=TRUE | Ghi chú cập nhật phiên bản |
| `created_by_id` | VARCHAR(64) | FOREIGN KEY (`munashi_users.id`) ON DELETE SET_NULL | Người thực hiện triển khai |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, AUTO_NOW_ADD | Thời điểm snapshot |
