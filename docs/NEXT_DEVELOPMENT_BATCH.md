# NEXT DEVELOPMENT BATCH

## Selected modules (3)

1. Infrastructure & test foundation.
2. Authentication & Security completion.
3. Organizations & RBAC completion.

These are selected because source already exists and is partially connected; completing it avoids rework and establishes the tenant/security boundary required by every project, form and submission API.

## Scope

- Pin/rebuild a reproducible Python environment matching the chosen supported Django version.
- Add isolated PostgreSQL development/test profile; enable PostGIS only when a GIS model is introduced. Add Redis health only if a real task is included.
- Make frontend profiles explicit: `mock`, `local-api`, and production; provide one root startup command.
- Finish reset-password token lifecycle, JWT refresh handling, MFA login contract, API-token authentication/rotation rules.
- Harden organization membership/invitation/owner rules and tenant selection.
- Repair OpenAPI annotations and generate a contract snapshot.
- Replace false-green scripts with strict backend and real browser tests for this slice.

## Database changes

- Password-reset token model (hashed token, user FK, expiry, consumed timestamp).
- Consider removing or formally constraining `User.organization_id` after data migration; membership remains source of truth.
- Invitation indexes/constraints for active duplicate invitations.
- Optional access/security event detail fields only after a privacy review.

## API changes

- Complete `/auth/forgot-password/` and `/auth/reset-password/`.
- Add explicit MFA challenge/verification contract and refresh-token recovery in the client.
- Document all existing Auth/Organization/Audit operations with request/response serializers.
- Add organization update/delete semantics only after owner/last-owner rules are specified.

## Files expected to change

`backend/config/settings.py`, Auth/Organization models/migrations/serializers/views/permissions, new `backend/tests/`, `frontend/src/services/api/*`, Auth/Org contexts/pages, environment examples, Docker Compose and test configuration.

## Tests

- Unit: token hashing/expiry, MFA backup-code consumption, permission predicates.
- API: register/login/refresh/logout/reset, profile, token ownership, org CRUD/invite/accept/member roles.
- Security: cross-organization access denied, last owner protected, inactive user denied, brute-force/rate-limit policy.
- Database: migrations on empty PostgreSQL, constraints, rollback-safe migration test.
- E2E real: register -> login -> create org -> invite/accept -> change role -> audit entry, with database assertions.

## Acceptance criteria

- Clean environment installs exactly pinned dependencies and starts with one documented command.
- All tests fail correctly on intentional assertion failure and publish totals.
- No endpoint in this slice lacks OpenAPI request/response documentation.
- Real browser flow persists through backend restart and is verified by ORM query.
- Mock and real profiles are clearly separated; neither silently falls back to the other.
- No critical/high security finding remains in this slice.
