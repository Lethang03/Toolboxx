# FRONTEND–BACKEND GAP ANALYSIS

## Actual adapter boundary

`frontend/src/services/index.ts` selects real adapters only for `authService`, `orgService`, and `auditService` when `VITE_USE_MOCK !== 'true'`. Every other exported service is unconditionally the mock implementation.

| Frontend capability | Current persistence | Missing backend work |
|---|---|---|
| Projects/archive/trash/clone/views | LocalStorage | project models, permissions, CRUD, lifecycle API |
| Forms/builder/version/deploy | LocalStorage | assets, versions, deployment state, schema validation, XForm generation |
| XLSForm | client parser/blob | pyxform ingestion, validation errors, canonical XLSX/XForm exports |
| Attachments/media | mock records | multipart/object storage, metadata, checksums, access control |
| Submissions/offline sync | LocalStorage | submission/repeat/media models, idempotency, conflict handling, OpenRosa |
| Sharing/ownership | mock records | project role/object permissions, transfer transaction/audit |
| Reports/maps | mock aggregation | query/aggregation API, PostGIS/geospatial indexes |
| Exports | browser blob/mock job | Celery job, durable result, ZIP media, retention |
| Billing | mock/synthetic | provider integration, immutable ledger/webhooks/entitlements |
| Webhooks | mock delivery | SSRF-safe dispatcher, HMAC, retry/backoff, logs |
| AI | mock jobs | consent, provider adapter, worker, cost/status/result persistence |
| Admin | mock metrics | DB/Redis/Celery/storage probes and authorization |

## Integration defects

1. Default `USE_MOCK` is false, but no root development command starts frontend and backend together. Browser suites that assume mock login now time out.
2. Existing Playwright scripts are not connected to `npm test`; several catch failures and still exit 0.
3. Frontend types and backend serializer shapes mix camelCase and snake_case duplicates.
4. No generated client or contract test prevents drift.
5. CORS/API base URL and environment files are not documented as a single reproducible profile.

## Required migration rule

Replace one service boundary at a time with a real vertical slice and retain the mock behind an explicit `VITE_USE_MOCK=true` demo profile. Acceptance requires a database assertion, not merely a successful toast or HTTP stub.
