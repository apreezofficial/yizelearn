# API recheck — December 5, 2026

**Configured API:** `https://16-170-53-222.sslip.io`
**Checked at:** `2026-12-05T13:39:49.614Z` UTC
**Method:** anonymous, read-only GET checks. No signup/login, provider exchange, course edit, enrollment, order, upload, payment or ticket mutations were performed.

## Comparison with the previous audit

- Existing web audit: **41 routes; 30 contract-response mismatches**, unchanged from the previous audit at `2026-12-04T18:37:39.854Z`.
- **0 observed changes** in HTTP status, collection record count or legal-placeholder warning across those same routes.
- The live OpenAPI still contains **361 operations across 294 paths**, version **1.0.0**. Compared structurally with the previously retrieved full contract, there are **0 added operations, 0 removed operations, 0 changed operations and 0 changed/new schemas**. This does not prove that implementation code behind the contract is unchanged.
- `GET /v1/categories` and `/v1/courses` still return HTTP 200 with **zero records**; course suggestions also return an empty list.
- Help categories/articles and support topics still return **404**.
- Both legal documents still trigger the placeholder/test-content warning.

## Expanded route checks

Checked **66** documented GET routes with no resource ID and no required query value, using `Cache-Control: no-cache`:

- **51** returned 404 instead of their documented anonymous response.
- **8** returned the expected unauthenticated 401.
- **7** public routes returned 200.

The expanded count includes additional routes, so **51 must not be compared directly to the original 30 as a regression**. The original matched 41-route set is unchanged.

Responses included fresh December 5 server dates and distinct `X-Request-Id` values. Examples for backend log lookup:

| Request | Response | Request ID |
| --- | --- | --- |
| `/v1/instructor/dashboard` | 404 | `a2b3fb2f-a6f9-4f6f-91a4-d0b0eb40f55d` |
| `/v1/me/enrollments` | 404 | `a8ac0767-3719-4fad-af7d-f5f5d22b9272` |
| `/v1/admin/cohorts` | 404 | `2ff34eb9-20c0-464e-a38d-915ae59208e8` |
| `/v1/help/articles` | 404 | `efee41e3-5547-4903-a9f4-ae32a33d80a7` |

## Production website proxy

Also tested `https://yizelearn.com/yz/...` to check the origin used by the deployed web app:

| Web proxy request | Observed |
| --- | --- |
| `/yz/config` | 200 |
| `/yz/courses?limit=1` | 200; 0 records |
| `/yz/help/articles?limit=1` | 404 |
| `/yz/instructor/dashboard` | 404 |

Swagger's live `/docs/init.js` still loads `/docs/openapi.json`, so the comparison uses the contract the live documentation currently displays.

## What this establishes and what it does not

The changes are **not observable on the configured API host or the sampled production web proxy responses yet**. Changes may exist in a different environment, an undeployed branch, or authenticated operations that were not tested. Do not infer that no backend work has happened.

Protected-route 404s were observed without credentials. They do not match the documented anonymous response, but they do not conclusively prove how the same route behaves for an authorized account. Real learner/instructor/manager/admin test identities are required to verify authenticated transactions and role/ownership enforcement.

Ask the backend developer to confirm the currently deployed API base URL, build/commit identifier, rollout completion, reverse-proxy target and migration/worker state. If the host has changed, update `API_URL` and the Vercel environment before rerunning integration checks. Do not guess or switch the app to an unconfirmed endpoint.

## Evidence

- `web/docs/api-audit.json`: refreshed original 41-route audit.
- `web/docs/api-audit-expanded.json`: expanded results, response dates/request IDs, and production proxy checks.
- `remaining-apis.md`: full handoff; current requirements and instructor flow are included in its appendices.

No frontend contract changes are justified by the currently served OpenAPI comparison. Do not replace working bindings with guessed endpoints or mock successful responses.
