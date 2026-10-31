# MUNASHI TOOLBOX — API IMPLEMENTATION MATRIX
# REST API V1 SPECIFICATION & IMPLEMENTATION STATUS

## I. MÔ TẢ TỔNG QUAN
- **Base URL:** `http://127.0.0.1:8000/api/v1`
- **Documentation:**
  - Swagger UI: `http://127.0.0.1:8000/api/docs/`
  - ReDoc: `http://127.0.0.1:8000/api/redoc/`
  - OpenAPI 3.0 Schema: `http://127.0.0.1:8000/api/schema/`
- **Authentication Scheme:** `Bearer <JWT_ACCESS_TOKEN>`

---

## II. MA TRẬN ENDPOINTS ĐÃ TRIỂN KHAI VÀ NGHIỆM THU

### 1. Module 01: Infrastructure & Health
| Endpoint | Method | Quyền hạn | Request Body | Response Body | Trạng thái |
| :--- | :---: | :---: | :--- | :--- | :---: |
| `/api/v1/health/` | `GET` | Public | None | `{ status: "healthy", services: { database: {...}, python: {...} } }` | **COMPLETED** |
| `/api/docs/` | `GET` | Public | None | Swagger UI Interactive Interface | **COMPLETED** |
| `/api/schema/` | `GET` | Public | None | OpenAPI 3.0 Specification YAML/JSON | **COMPLETED** |

### 2. Module 02: Authentication & Security
| Endpoint | Method | Quyền hạn | Request Body | Response Body | Trạng thái |
| :--- | :---: | :---: | :--- | :--- | :---: |
| `/api/v1/auth/register/` | `POST` | Public | `{ email, password, fullName, role? }` | `{ user: {...}, token, refresh }` | **COMPLETED** |
| `/api/v1/auth/login/` | `POST` | Public | `{ email, password, otp? }` | `{ user: {...}, token, refresh }` hoặc `{ mfa_required: true }` | **COMPLETED** |
| `/api/v1/auth/logout/` | `POST` | IsAuthenticated | `{ refresh? }` | `{ message: "Đăng xuất thành công." }` | **COMPLETED** |
| `/api/v1/auth/me/` | `GET` | IsAuthenticated | None | `User` entity | **COMPLETED** |
| `/api/v1/auth/profile/` | `PUT` | IsAuthenticated | `{ fullName?, phone?, language? }` | `User` entity | **COMPLETED** |
| `/api/v1/auth/change-password/` | `POST` | IsAuthenticated | `{ currentPassword, newPassword }` | `{ message: "Đổi mật khẩu thành công." }` | **COMPLETED** |
| `/api/v1/auth/forgot-password/` | `POST` | Public | `{ email }` | `{ message: "..." }` | **COMPLETED** |
| `/api/v1/auth/reset-password/` | `POST` | Public | `{ token, password }` | `{ message: "Đặt lại mật khẩu thành công." }` | **COMPLETED** |
| `/api/v1/auth/mfa/setup/` | `POST` | IsAuthenticated | None | `{ secret, qr_code_uri, backup_codes }` | **COMPLETED** |
| `/api/v1/auth/mfa/verify/` | `POST` | IsAuthenticated | `{ code: "123456" }` | `{ verified: true, success: true }` | **COMPLETED** |
| `/api/v1/auth/mfa/disable/` | `POST` | IsAuthenticated | `{ password }` | `{ success: true, message: "..." }` | **COMPLETED** |
| `/api/v1/auth/tokens/` | `GET` | IsAuthenticated | None | `ApiToken[]` | **COMPLETED** |
| `/api/v1/auth/tokens/` | `POST` | IsAuthenticated | `{ name }` | `ApiToken` entity với `token` plain-text | **COMPLETED** |
| `/api/v1/auth/tokens/:id/` | `DELETE` | IsAuthenticated | None | `{ message: "Đã thu hồi token." }` | **COMPLETED** |

### 3. Module 03: Organization & RBAC
| Endpoint | Method | Quyền hạn | Request Body | Response Body | Trạng thái |
| :--- | :---: | :---: | :--- | :--- | :---: |
| `/api/v1/organizations/` | `GET` | IsAuthenticated | None | `Organization[]` (Tổ chức sở hữu hoặc tham gia) | **COMPLETED** |
| `/api/v1/organizations/` | `POST` | IsAuthenticated | `{ name, description?, plan? }` | `Organization` entity | **COMPLETED** |
| `/api/v1/organizations/:id/` | `GET` | IsOrgMember | None | `Organization` entity | **COMPLETED** |
| `/api/v1/organizations/:id/` | `PUT` | IsOrgAdminOrOwner | `{ name?, description?, settings? }` | `Organization` entity | **COMPLETED** |
| `/api/v1/organizations/:id/members/` | `GET` | IsOrgMember | None | `OrganizationMember[]` | **COMPLETED** |
| `/api/v1/organizations/:id/members/invite/` | `POST` | IsOrgAdminOrOwner | `{ email, role }` | `OrganizationInvitation` entity với `inviteLink` | **COMPLETED** |
| `/api/v1/organizations/invitations/accept/` | `POST` | IsAuthenticated | `{ token }` | `{ message: "...", organization: {...} }` | **COMPLETED** |
| `/api/v1/organizations/:id/members/:memberId/` | `PUT` | IsOrgAdminOrOwner | `{ role }` | `OrganizationMember` entity | **COMPLETED** |
| `/api/v1/organizations/:id/members/:memberId/` | `DELETE` | IsOrgAdminOrOwner | None | `{ message: "Đã xóa thành viên." }` | **COMPLETED** |
| `/api/v1/organizations/:id/usage/` | `GET` | IsOrgMember | None | Quota metrics (submissions, storage, projects, members) | **COMPLETED** |
| `/api/v1/organizations/:id/plan/` | `PUT` | IsOrgAdminOrOwner | `{ plan, billing_cycle? }` | `Organization` entity | **COMPLETED** |

### 4. Module 18: Audit Events (Core)
| Endpoint | Method | Quyền hạn | Request Body | Response Body | Trạng thái |
| :--- | :---: | :---: | :--- | :--- | :---: |
| `/api/v1/audit-logs/` | `GET` | IsAuthenticated | Query params: `action`, `resource_type` | `PaginatedResponse<AuditEvent>` | **COMPLETED** |

### 5. Module 04: Project Management
| Endpoint | Method | Quyền hạn | Request Body | Response Body | Trạng thái |
| :--- | :---: | :---: | :--- | :--- | :---: |
| `/api/v1/projects/` | `GET` | IsAuthenticated | Query: `orgId`, `search`, `status` | `Project[]` (Dự án thuộc tổ chức của user) | **COMPLETED** |
| `/api/v1/projects/` | `POST` | IsAuthenticated | `{ title, description?, sector?, organizationId? }` | `Project` entity với FormAsset tự động | **COMPLETED** |
| `/api/v1/projects/:id/` | `GET` | IsAuthenticated | None | `Project` entity | **COMPLETED** |
| `/api/v1/projects/:id/` | `PUT` | IsAuthenticated | `{ title?, description?, sector?, status? }` | `Project` entity | **COMPLETED** |
| `/api/v1/projects/:id/` | `DELETE` | IsAuthenticated | Query: `permanent=true\|false` | `{ message: "..." }` | **COMPLETED** |
| `/api/v1/projects/:id/clone/` | `POST` | IsAuthenticated | `{ newTitle? }` | Bản sao `Project` + bản sao FormAsset | **COMPLETED** |
| `/api/v1/projects/trash/` | `GET` | IsAuthenticated | None | `Project[]` (Danh sách dự án trong thùng rác) | **COMPLETED** |
| `/api/v1/projects/trash/:id/` | `POST` | IsAuthenticated | `{ action: "restore"\|"delete" }` | `{ message: "..." }` | **COMPLETED** |
| `/api/v1/projects/:id/collaborators/` | `GET` | IsAuthenticated | None | `ProjectCollaborator[]` | **COMPLETED** |
| `/api/v1/projects/:id/collaborators/` | `POST` | IsAuthenticated | `{ email, role, rowLevel? }` | `ProjectCollaborator` entity | **COMPLETED** |
| `/api/v1/projects/:id/collaborators/:cId/` | `PUT` | IsAuthenticated | `{ role?, rowLevel? }` | `ProjectCollaborator` entity | **COMPLETED** |
| `/api/v1/projects/:id/collaborators/:cId/` | `DELETE` | IsAuthenticated | None | `{ message: "Đã xóa cộng tác viên." }` | **COMPLETED** |
| `/api/v1/projects/:id/ownership/` | `GET` | IsAuthenticated | None | `OwnershipTransferRecord[]` | **COMPLETED** |
| `/api/v1/projects/:id/ownership/` | `POST` | IsAuthenticated | `{ newOwnerId, reason? }` | `OwnershipTransferRecord` entity | **COMPLETED** |

### 6. Module 05 & 06: Form Asset & Versioning & Engine
| Endpoint | Method | Quyền hạn | Request Body | Response Body | Trạng thái |
| :--- | :---: | :---: | :--- | :--- | :---: |
| `/api/v1/projects/:id/form/` | `GET` | IsAuthenticated | None | `FormSchema` entity (questions, pages, version) | **COMPLETED** |
| `/api/v1/projects/:id/form/` | `PUT` | IsAuthenticated | `{ title?, questions, pages? }` | `FormSchema` entity đã lưu | **COMPLETED** |
| `/api/v1/projects/:id/form/deploy/` | `POST` | IsAuthenticated | `{ versionTag?, notes? }` | `FormSchema` entity + tạo snapshot lịch sử | **COMPLETED** |
