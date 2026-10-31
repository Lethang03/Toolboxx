# API CURRENT STATE

Base prefix: `/api/v1`; documentation: `/api/schema/`, `/api/docs/`, `/api/redoc/`.

| Method | Route | Auth / permission | Model | Frontend consumer | Status |
|---|---|---|---|---|---|
| GET | `/health/` | public | DB connection | none | IMPLEMENTED |
| POST | `/auth/register/` | public | User, AuditEvent | AuthContext | PARTIAL |
| POST | `/auth/login/` | public | User, AuditEvent, JWT | AuthContext | IMPLEMENTED source; E2E unverified |
| POST | `/auth/logout/` | JWT | JWT blacklist, AuditEvent | AuthContext | PARTIAL |
| POST | `/auth/token/refresh/` | refresh token | JWT | no refresh interceptor | PARTIAL |
| GET | `/auth/me/` | JWT | User | AuthContext | IMPLEMENTED |
| PUT | `/auth/profile/` | JWT | User, AuditEvent | Profile | IMPLEMENTED |
| POST | `/auth/change-password/` | JWT | User, AuditEvent | Profile | IMPLEMENTED source |
| POST | `/auth/forgot-password/` | public | none | Forgot password | MOCK-LIKE response only |
| POST | `/auth/reset-password/` | public | none | Reset password | NOT IMPLEMENTED securely |
| POST | `/auth/mfa/setup|verify|disable/` | JWT | User, AuditEvent | Profile | PARTIAL |
| GET, POST | `/auth/tokens/` | JWT | ApiToken | Profile | PARTIAL |
| DELETE | `/auth/tokens/{id}/` | owner | ApiToken | Profile | PARTIAL |
| GET, POST | `/organizations/` | JWT | Organization, Member, Audit | Organizations | PARTIAL |
| GET, PUT | `/organizations/{id}/` | member/admin | Organization | Organizations | PARTIAL |
| GET | `/organizations/{id}/members/` | member | Member | Organizations | PARTIAL |
| POST | `/organizations/{id}/members/invite/` | admin/owner | Invitation | Organizations | PARTIAL; no delivery |
| POST | `/organizations/invitations/accept/` | JWT | Invitation, Member | no verified consumer | PARTIAL |
| PUT, DELETE | `/organizations/{id}/members/{memberId}/` | admin/owner | Member | Organizations | PARTIAL |
| GET | `/organizations/{id}/usage/` | member | synthetic counts | Billing/Org | PARTIAL |
| PUT | `/organizations/{id}/plan/` | owner | Organization | Billing | UI plan change, not billing |
| GET | `/audit-logs/` | JWT | AuditEvent | Audit page | PARTIAL |

Request/response serializers exist for User, registration/login/password/profile/token, Organization/Member/Invitation and AuditEvent. Most APIViews do not declare schema serializers, so OpenAPI generation omitted operations and reported inference errors plus an organization operation-ID collision.

Runtime probes: health and schema returned HTTP 200; protected endpoints returned 401 without credentials. No fake response was used as proof of domain persistence. Authenticated read/write verification was not run because the audit prohibited uncontrolled writes to the existing development data and there is no isolated test database suite.

All project/form/submission/report/export/map/webhook/AI/admin-domain routes are **NOT IMPLEMENTED**.
