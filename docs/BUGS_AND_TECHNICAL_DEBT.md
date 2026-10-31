# BUGS AND TECHNICAL DEBT

| Priority | Finding | Impact |
|---|---|---|
| P0 | Browser test scripts can report FAIL but exit 0 | false-green CI and acceptance |
| P0 | Password reset endpoint does not validate/consume a reset token | security/functionality gap |
| P0 | No tests for authentication, RBAC or tenant isolation | authorization regressions undetected |
| P1 | Default frontend selects real Auth/Org/Audit while test/demo setup assumes mock | login-dependent app/tests fail |
| P1 | Installed Django 6.1.2 contradicts declared `<5.2` | irreproducible environment |
| P1 | Secret key has an insecure source default and DEBUG defaults true | unsafe deployment defaults |
| P1 | No project/form/submission backend | core product cannot durably collect data |
| P1 | “Kobo compatible” description is unsupported | product/compliance risk |
| P1 | OpenAPI generation drops many APIViews | incomplete contract/client generation |
| P1 | Organization `usage` and plan update can be mistaken for real billing | business correctness risk |
| P2 | Custom expression evaluator is not standards-complete | forms behave differently from ODK/Kobo |
| P2 | Offline queue lacks sync protocol, idempotency and conflicts | duplicate/lost submissions |
| P2 | User has loose `organization_id` plus memberships | inconsistent tenant context |
| P2 | Large single frontend files and 922 KB main bundle | maintainability/performance |
| P2 | Numerous React hook/purity lint warnings | stale state and unstable renders |
| P2 | Mojibake appears in backend source messages | broken Vietnamese API text |
| P2 | Docker stack declared but not runtime-verified | environment confidence gap |
| P3 | Audit API caps at 100 without pagination contract | incomplete administration UX |

## Existing-working-tree warning

The backend, API adapters and several documentation edits predated this audit and are uncommitted. They must be reviewed and committed as a coherent batch only after tests pass; do not discard or overwrite them.
