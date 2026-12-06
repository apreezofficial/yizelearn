See [requirements-status.md](../../requirements-status.md) and [instructor-flow.md](../../instructor-flow.md) for the current requirements traceability and role onboarding.

# Web API integration audit

For the current learner, instructor and admin web handoff, see [`remaining-apis.md`](../../remaining-apis.md) at the repository root.

Scope: the Next.js website in `web/`. The separate React Native learner/instructor/admin apps are not changed by this audit.

Contract: `https://16-170-53-222.sslip.io/docs/openapi.json`, API version 1.0.0. Runtime base URL is configured by `API_URL`. Browser requests use the same-origin `/yz` proxy; bearer tokens are never sent with public requests. `api-contract.ts` and `api-contract-schemas.json` are generated from the live contract with `npm run generate:api`.

## Implemented connections

| Web feature | Contract endpoints | Behavior |
| --- | --- | --- |
| Authentication | `/config`, `/auth/signup`, `/auth/verify-email`, resend, login, MFA, password forgot/reset, Google federated start/exchange, refresh, logout | Real backend calls. Removed unsupported Apple button and fabricated terms-version fallback. Refresh rotation is single-flight, including a cross-tab browser lock where supported. |
| Catalogue/navigation/search | `/categories`, `/courses`, `/courses/suggestions`, course detail/curriculum/reviews/similar | Public API data only. Catalogue pagination follows server cursors. Empty and failed responses are distinct. Non-UUID sample course IDs no longer resolve. |
| Course prices | API `Money` values | Original billing currency and minor units; removed fixed sample FX rates and misleading currency controls. |
| Dashboard | `/me/home` | Greeting, current lesson, completion and recommendations come from the server. No invented streaks or learner counts. |
| Profile/preferences | GET/PATCH `/me`, GET/PUT `/me/notification-preferences` | Saves actual profile and notification changes; profile session identity updates after a successful save. |
| My courses/certification | `/me/enrollments`, enrollment detail/certification, course curriculum | Server enrollment IDs, lock state, progress and certificate requirements. No fabricated module list or progress. |
| Lessons | `/lessons/{id}`, `/playback`, PUT `/progress`, POST `/complete`, resources | Signed HLS playback; real progress heartbeats and completion. Public preview uses the public playback endpoint, not the protected lesson-detail route. A same-origin bridge sets the backend's media cookies as HttpOnly cookies for the media proxy. External CDN playback still depends on that CDN's CORS/cookie configuration. |
| Quizzes | quiz info, create/resume/get attempt, PUT answers, POST submit | Real attempt IDs, deadlines and scores; the server grades answers. |
| Assignments | assignment info, POST submissions | Written/project-link submissions with server results. File attachments remain a mobile-app flow; the website does not claim to upload files. |
| Wishlist | `/me/wishlist`, PUT/DELETE course | Account-backed, including cursor pagination; removed browser-only wishlist as a substitute for account state. |
| Cart/checkout/orders | `/me/cart`, items, promo, POST `/me/orders`, order list/detail | Server totals, actual promo validation, idempotent order creation, provider-returned payment instructions. A payment is never marked paid by the browser. Hosted payment links and bank details are shown only when returned by the API. |
| Certificates | `/certificates/verify/{code}`, `/me/certificates`, `/download` | Public verification and owner PDF download. Removed DEMO credential, generated example PNGs and the public made-up certificate editor. Revoked certificates cannot be downloaded from the UI. |
| Notifications | `/notifications`, read/read-all | Server records and actual read state with pagination. |
| Help/guides | `/help/categories`, `/help/articles`, article detail | Actual published articles and search. The help widget searches articles; it does not imitate an AI/support conversation. |
| Support | `/support/topics`, `/config` topics, `/support/tickets`, detail/replies | Actual tickets and reply bodies. `/config` is a documented alternative source for topic keys. Anonymous contact honestly opens an email; it does not pretend to create a ticket. |
| Legal/status | `/legal/terms`, `/legal/privacy`, `/health/ready` | API legal HTML is sanitized; health checks are real. No invented historical uptime. |

## Live backend findings — December 6

- The matched audit now passes all 41 anonymous HTTP/status checks (previously 30 mismatches). Expanded coverage passes 67 checks. These are auth/route checks, not proof of authorized functionality.
- Seventy sampled JSON responses match their documented schemas. The full OpenAPI now has 367 operations across 300 paths, with six additions and four changed schemas; the label is still 1.0.0, so compare the saved hash/snapshot as well as the version string.
- Courses, catalogue categories and help articles remain empty. Help categories have six records and support topics seven.
- Legal documents still explicitly contain testing/placeholder wording and are not publishable policy content.
- The backend now documents Beams user tokens. The installed frontend Pusher clients implement Channels; Beams device/browser push remains a separate pending integration.
- Zoom is reported connected/default, with new signed file and external/embedded join routes. Unsigned requests are rejected; valid resource/provider journeys require real account tests.
- See [the full recheck](../../api-recheck-2026-12-06.md), [remaining-apis.md](../../remaining-apis.md), [requirements-status.md](../../requirements-status.md) and [instructor-flow.md](../../instructor-flow.md).
- No real role credentials were supplied; no signup, upload, ticket, token issuance, course/session, enrollment or payment mutations were performed.

## Verification

- `npm run build`
- `npm run lint`
- `npm run audit:api` (nonzero exit reports HTTP/status mismatches; content warnings are separate)
- `npm run audit:api:expanded`
- `npm run audit:docs`
- `python scripts/audit-response-schemas.py` with the `jsonschema` Python package
- `METADATA_TEST_URL=http://localhost:3004 npm run check:metadata` after serving the production build on port 3004

Public social images were refreshed to reflect real empty/unavailable states. Old sample-course, demo-certificate and demo-account preview assets were removed. Private account pages use a branded fallback image, never screenshots of a real user's account.
