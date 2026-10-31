# KOBO COMPATIBILITY STATUS

## Verdict

Munashi currently reproduces parts of the Kobo user experience, but it is not protocol-compatible with KoboToolbox/KoboCollect and must not be advertised as such.

| Capability | Status | Evidence / gap |
|---|---|---|
| XLSForm authoring UI | PARTIAL | client schema and limited parser; no pyxform reference corpus |
| XForm generation | NOT IMPLEMENTED | no canonical XML generation/validation endpoint |
| XPath/ODK expressions | PARTIAL | custom subset; not full XPath/XForms semantics |
| Repeat/skip/calculate/validate | PARTIAL | browser implementation only |
| Form deployment/versioning | MOCK ONLY | no immutable server assets/deployments |
| Submission processing | MOCK ONLY | LocalStorage, no server XML/JSON pipeline |
| OpenRosa | NOT IMPLEMENTED | no formList/submission/media protocol routes |
| Offline collection | PARTIAL UI | local queue only; no durable sync/conflict/idempotency |
| KoboCollect integration | NOT IMPLEMENTED | no tested server URL/auth/form download/submission |
| KPI API v2 compatibility | NOT IMPLEMENTED | Munashi `/api/v1` is unrelated contract |
| Permissions | PARTIAL | organization roles only; no asset/object permission parity |
| Media attachments | MOCK ONLY | no object storage or OpenRosa media handling |

## Architecture options

### A. Integrate the Kobo stack

Highest compatibility and lowest risk for XForms/OpenRosa semantics, but operationally heavy (KPI, Enketo, PostgreSQL, Redis and additional Kobo services), higher upgrade burden, and AGPL/network-source obligations must be reviewed. Current Kobo documentation says API v2 is the supported API; deprecated v1 endpoints are removed in the 2.026 line. KPI is AGPL-3.0. Enketo also has attribution requirements.

### B. Independent backend with selected engines

Better product control and a smaller operational footprint, but full compatibility is expensive. Use pyxform for XLSForm conversion and a proven XForms engine (for example Enketo integration) rather than extending the custom evaluator into an undocumented clone. Implement only explicitly selected OpenRosa/KPI contracts.

## Recommendation

Run a time-boxed PoC before committing to either architecture:

1. Convert 10 reference XLSForms with pyxform and render them through Enketo versus the current engine.
2. Exercise repeat, relevance, constraint, calculation, multilingual media and choice filters.
3. Connect KoboCollect to a minimal OpenRosa form list/download/submission sandbox.
4. Record semantic differences and license/operations impact.

Recommended direction pending PoC: independent Munashi domain backend, pyxform conversion, Enketo-powered standards path, and a deliberately scoped OpenRosa compatibility adapter. Do not copy KPI code without an AGPL compliance decision.

Primary references reviewed: Kobo `kpi`, `formpack`, `kobo-docker`, `kobo-install`, official API documentation, and Enketo Core repositories (review date 2026-10-31).
