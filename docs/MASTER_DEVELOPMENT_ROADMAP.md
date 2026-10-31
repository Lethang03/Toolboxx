# MASTER DEVELOPMENT ROADMAP

Status is dependency-based, not a promise of completion dates.

## Batch 1 — Foundation, Auth, Organizations/RBAC

Execute `NEXT_DEVELOPMENT_BATCH.md`. Exit gate: reproducible stack and real tenant/security E2E.

## Batch 2 — Projects, Form Assets, Versioning

Create project lifecycle, immutable form asset/version models, project permissions/ownership, deployment state and frontend adapters. Exit gate: create project -> edit form schema -> create version -> reload from database.

## Batch 3 — XLSForm/XForm Engine PoC and Deployment

Run the pyxform/Enketo/OpenRosa PoC; decide architecture. Implement validated XLSForm import, canonical XForm generation and deployment artifacts only after the decision record. Exit gate: agreed reference corpus passes.

## Batch 4 — Submissions, Repeats, Media Storage

Implement submission/repeat models, object storage, checksums, validation history, atomic writes and secure media access. Exit gate: deployed form -> real submission -> media -> edit/history.

## Batch 5 — Offline/OpenRosa Sync and KoboCollect

Implement scoped form list/download/submission protocol, idempotency keys, queued sync, conflict policy and device tests. Exit gate: offline submission synchronizes exactly once through KoboCollect/reference client.

## Batch 6 — Reports, GIS, Exports

Add aggregations, PostGIS fields/indexes, GeoJSON, map filtering, Celery exports and ZIP media. Exit gate: database-backed Submission GPS -> Map -> Export workflow.

## Batch 7 — Webhooks and Integration Reliability

Add allow-list/DNS/IP SSRF defenses, HMAC, delivery persistence, retry/backoff/dead-letter handling and observability. Exit gate: deterministic signed delivery/retry tests.

## Batch 8 — Audit/Admin, Security and Operations

Complete access/audit logs, background-job/storage monitoring, backups/restore drill, rate limits, secrets, retention and deployment hardening.

## Batch 9 — AI Processing (optional extension)

Only after the core collection flow is production-ready: provider abstraction, consent/PII policy, job/cost/result persistence, review workflow and failure handling.

## Batch 10 — Billing/SSO/Enterprise extensions

Payment provider, entitlement ledger, invoices, SAML/OIDC and enterprise administration. These remain lower priority than reliable collection and storage.

## Release gates applying to every batch

- database migration and rollback plan;
- API contract and permission matrix;
- frontend real adapter with no silent mock fallback;
- unit/API/integration/E2E tests with strict exit codes;
- security/privacy review proportional to data handled;
- observable health, documented limitations and backup implications.
