# DATABASE CURRENT STATE

## Verified development database

- Engine: SQLite (`backend/db.sqlite3`).
- Migrations: synchronized; no pending migration plan.
- Runtime connection: successful through Django ORM.
- Persistence: file-backed and contains data at audit time; restart persistence was not destructively tested.
- PostgreSQL/PostGIS/Redis: declared in Compose but not running because Docker Engine was unavailable.
- MongoDB: not configured in this implementation.
- Backup configuration: none verified for SQLite; no working container backup job verified.

## Tables and row counts (non-sensitive)

| Table group | Tables | Rows observed |
|---|---|---:|
| Munashi users | `munashi_users` | 3 |
| API tokens | `munashi_api_tokens` | 0 |
| Organizations | `munashi_organizations` | 4 |
| Memberships | `munashi_org_members` | 5 |
| Invitations | `munashi_org_invitations` | 1 |
| Audit events | `munashi_audit_events` | 7 |
| JWT outstanding/blacklist | 2 tables | 4 / 0 |
| Django auth/content/admin/session/migrations | 8 tables | framework data |

There are 17 tables total. There are no project, form, form-version, deployment, question, choice, submission, repeat, media, export, webhook, AI-job, billing-ledger or GIS domain tables.

## Schema quality

- Foreign keys exist for organization owner/member/inviter and audit user.
- Unique constraints exist for email, organization membership pair and invitation token.
- Useful indexes exist on email, audit action/resource/timestamp and token hash.
- `User.organization_id` is a loose string rather than a foreign key and duplicates membership context.
- SQLite cannot validate PostGIS behavior or production concurrency.
- Seed command exists, but seed idempotency and test isolation have no automated tests.

## Safety note

No database write, reset, truncate, migration reset or volume deletion was performed during this audit.
