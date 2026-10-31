# MUNASHI TOOLBOX — PROJECT CURRENT STATE AUDIT

Audit date: 2026-10-31 (Asia/Saigon)  
Repository: `F:\Toolbox`  
Branch / HEAD: `master` / `022b5e3`  
Method: source inspection, Git verification, non-destructive database queries, Django checks, HTTP probes, frontend build/lint, and Playwright reruns.

## Executive verdict

The repository is **not a production-complete survey platform**. It contains a large, functional React demonstration layer backed mostly by LocalStorage mocks, plus an uncommitted Django backend slice for Authentication, Organizations and Audit. The complete real chain `Frontend -> API -> Backend -> Database` is only partially wired and was not proven by an automated backend/database E2E suite.

The earlier nine feature commits (`6d351ea` through `e56131e`) all exist. Their “328/328” claim describes browser scenarios against the mock implementation, not 328 independently registered tests against a real backend. Current default integration changes invalidate several of those scenarios because Auth/Organizations/Audit now select the real API unless `VITE_USE_MOCK=true`.

## Repository and Git evidence

- Present: `frontend/`, `backend/`, `docker/`, `docs/`, root architecture/configuration documents.
- Frontend: React 19 + TypeScript + Vite 8; production build succeeds.
- Backend: Django/DRF source exists in untracked files under `backend/apps`, `backend/config`, and `backend/manage.py`.
- Database: `backend/db.sqlite3` exists; PostgreSQL/Redis are declared in Docker Compose but Docker Engine was not running.
- Working tree was dirty before this audit. Existing modified/untracked source was preserved. Important changes include the entire backend and `frontend/src/services/api/`.
- All reported commits exist: `6d351ea`, `4e83906`, `6d87d84`, `6cb5889`, `85eda8a`, `c7d870d`, `cde014f`, `3059a75`, `e56131e`.

## Current component state

| Layer | Verified state | Classification |
|---|---|---|
| Frontend UI | 19 module surfaces exist; build passes | PARTIAL |
| Service layer | Auth/Org/Audit can use HTTP; all other services forced to mock | PARTIAL |
| Backend | Core health, Auth, Organizations, Audit only | PARTIAL |
| Database | SQLite, 17 tables, migrations synchronized | PARTIAL / development only |
| PostgreSQL/PostGIS | Compose declaration only; runtime unavailable | NOT TESTED |
| Redis/Celery | Compose declaration only; no task implementation verified | NOT IMPLEMENTED / NOT TESTED |
| Object/media storage | local media settings only; no S3/MinIO implementation | NOT IMPLEMENTED |
| OpenRosa/Kobo API | no endpoints | NOT IMPLEMENTED |
| Automated backend tests | Django discovered 0; pytest not installed in active environment | NOT IMPLEMENTED |
| Full real E2E | no backend/database E2E proof | NOT IMPLEMENTED |

## Runtime evidence

- `python backend/manage.py check`: passed.
- Active environment: Python 3.14.7 and Django 6.1.2. This contradicts `requirements.txt` (`Django>=5.1,<5.2`) and is a reproducibility defect.
- `showmigrations`: all current migrations applied; `migrate --plan`: no operations.
- Health endpoint returned 200 and real SQLite health data.
- Protected Auth/Organization/Audit GETs returned 401 without credentials, proving permission enforcement at the boundary.
- OpenAPI endpoint returned 200 but emitted many serializer inference errors and an operation ID collision; schema is incomplete.
- Docker Compose defines database, Redis, backend, worker, beat, but Docker daemon was unavailable; no container health/persistence claim is made.

## Documentation verification

All specifically requested acceptance documents were found except exact-name `KNOWN_LIMITATIONS.md` and `DATABASE_SCHEMA.md` inside `docs`; equivalents exist as `docs/KNOWN_LIMITATIONS.md` and root `DATABASE_SCHEMA.md`. `API_CONTRACT_DRAFT.md` exists. Earlier documents conflict with current source when they state “100% complete” or imply real Celery, HMAC, SSRF, AI, SSO, file export, or backend E2E.

## Decision

Do not rebuild the frontend. Preserve its mock layer as a demo/test fixture, but make environment selection explicit. Continue with the foundational real vertical slice described in `NEXT_DEVELOPMENT_BATCH.md`. Do not claim Kobo compatibility until reference XForms/OpenRosa/API tests pass.
