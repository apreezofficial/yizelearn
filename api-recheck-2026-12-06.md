# API documentation recheck — December 6, 2026

**API:** `https://16-170-53-222.sslip.io`
**Evidence time:** `2026-12-06T15:22:18.174Z` UTC
**Published version:** `1.0.0` (unchanged label; the contract itself changed)
**Canonical contract SHA-256:** `9fb4345019ffbcc0869a11f1d795fdf9bd2982e5d3d49cfe3d68e0ca319b14ed`

## Outcome

The deployment is observably different from December 5. The previous anonymous route/status failures are resolved on the matched checks. The production web proxy now shows the same improvement. **This does not establish that all authenticated workflows, integrations or requirements work.**

| Check | December 5 | December 6 |
| --- | --- | --- |
| Matched web audit | 41 checks; 30 status mismatches | 41 checks; **0 status mismatches** |
| Expanded static GET audit | 66 checks; 51 status mismatches | 67 checks; **0 status mismatches**, including the new Beams token route |
| OpenAPI operations / paths | 361 / 294 | **367 / 300** |
| Published courses / catalogue categories | 0 / 0 | **0 / 0** |
| Help articles | 404 | **200; 0 records** |
| Help categories | 404 | **200; 6 records** |
| Support topics | 404 | **200; 7 records** |
| Legal terms/privacy | Placeholder/test wording | **Still placeholder/test wording** |

All **70 sampled JSON responses** validated against their documented OpenAPI 3.1 / JSON Schema Draft 2020-12 response schemas, including format checking. These cover anonymous responses and public collections; empty collections do not validate real populated course/enrollment/assessment records.

## New operations

- `GET /v1/files/{uploadId}/{fileName}`
- `GET /v1/certificate-files/{fileId}`
- `GET /v1/export-files/{exportId}`
- `GET /v1/live-join/{sessionId}`
- `GET /v1/live-join/{sessionId}/embed`
- `GET /v1/me/beams-token`

## Changed contracts and practical effects

### Pusher Beams, not automatic compatibility with Channels

`GET /v1/me/beams-token` is bearer-protected and returned 401 anonymously. The documented success shape is `{"token":"<JWT>"}`; the optional `user_id` query must equal the signed-in user. Tokens are described as user-scoped, server-signed and valid for 12 hours, with service-unavailable behavior when Beams is unconfigured.

The installed frontend packages are **Pusher Channels** clients (`pusher-js` and `@pusher/pusher-websocket-react-native`), not Beams device/browser push integration. No Beams SDK/service worker/device registration was installed or activated by this audit. Supply the public Beams instance configuration and implement the correct frontend token/device lifecycle before claiming delivery. The proposed Channels `/realtime/pusher/auth` route remains optional only if Channels is also desired; it must not be listed as a missing prerequisite for Beams itself.

The route describes 503 in text/x-errors while the response list relies on a default response. Add an explicit 503 response entry for clearer code generation and testing. Authenticated token issuance, wrong-user rejection, logout cleanup, permissions, APNs/FCM/web configuration and real push delivery remain untested.

### Signed files and certificates/exports

New routes expose individual uploaded files, certificate PDFs/previews and export artifacts through issuer-generated, expiring signed URLs. Unsigned calls to all three route families returned **403 forbidden**. No file was downloaded through an authorized link.

Certificate and regular export links are documented as valid for 15 minutes; export share links for 24 hours; the export artifact itself for seven days. Enforce issuance ownership/enrollment, purpose, path/file binding, expiry, revocation and correct content type. Do not construct signatures in clients or store signed URLs in social metadata, logs or analytics.

### Live external and in-page joins

`JoinInfo` gains optional `embedUrl`. The new embed endpoint returns `EmbedInfo` for browser Zoom Meeting SDK use. It contains runtime credentials: SDK signature, meeting/passcode, name/email, learner registrant token and host ZAK. Never persist, cache, log or place these in error telemetry or share metadata. Keep the external `joinUrl` fallback when embedding is unavailable.

Both join paths rejected unsigned requests with **403**. A valid one-time join, replay/expiry, ended-session behavior, attendance and actual embedded meeting were not tested.

### Zoom configuration and host availability

`/config` now reports **Zoom connected and selected as the default**. This is a configuration signal, not evidence of a completed class.

`ZoomConfigInput` adds `hostUser`, `webhookSecretToken`, `sdkClientId` and `sdkClientSecret`. The host field supports multiple configured hosts for overlapping sessions; server credentials remain write-only. Schedule/reschedule now document 409 **`no_live_host_available`**. Handle it as a real conflict with a useful rescheduling action, not a fake successful booking.

### Share-link response mismatch found and corrected

The native instructor app read `url`/`joinUrl`, but `InstructorLiveShareLinkResponse` requires **`shareUrl`** plus role (`viewer`/`moderator`). Its client type and sharing action were corrected to read `shareUrl`. This is a small client compatibility correction, not an end-to-end test of a real class.

There is a documentation ambiguity to resolve: the protected share-link endpoint promises an app deep link requiring a signed-in booked user, while the new public redirect description refers to the instructor share link targeting the signed redirect. Confirm the intended URL and ensure a share action never distributes a moderator's one-time provider credential.

## Production website proxy

The live `https://yizelearn.com/yz/...` checks returned:

- `/yz/config`: **200**.
- `/yz/courses?limit=1`: **200**; 0 records.
- `/yz/help/articles?limit=1`: **200**; 0 records.
- `/yz/instructor/dashboard`: **401**.

## Security and scope limits

- A deliberately nonexistent API route still returned 404, rather than the 401 returned for documented protected routes.
- Five new signed file/join requests without signatures returned 403. No valid or personal one-time link was consumed.
- No account, invitation, enrollment, notification token, upload, ticket, session, meeting, payment or course was created or mutated. No actual provider/session credentials were acquired or logged.
- 401 proves the anonymous auth gate matches the contract; it does not prove role permissions, ownership, database behavior or authorized transaction success.
- Instructor public registration/applications, general prerequisites/audio lessons, badge earning and SCORM/xAPI are still not newly implemented by this contract update. Keep the requirements matrix honest.

## Remaining delivery order

1. Publish actual categories/courses/help articles and approved legal copy.
2. Provide real role test accounts through a secure channel and execute instructor creation/review, manager cohorts and learner learning/checkout/certification journeys.
3. Align the frontend with the newly documented Beams design; agree whether Channels remains an additional live-update feature.
4. Validate media generation and signed downloads, Zoom host allocation, safe sharing and valid external/embedded live joins using real records.
5. Complete the outstanding web controls and accessibility/privacy/load/operations evidence in the requirements matrix.

## Saved evidence and repeatable tools

- `web/docs/api-audit.json`: original matched web checks.
- `web/docs/api-audit-expanded.json`: expanded checks, request IDs/server dates and production proxy results.
- `web/docs/api-response-schema-audit.json`: 70 response-schema validations; no raw account/token bodies.
- `web/docs/api-negative-access-audit.json`: unsigned-link and auth/unknown-route checks.
- `web/docs/api-contract-diff.json`: structural contract changes and hash.
- `web/docs/openapi.snapshot.json`: full current public OpenAPI snapshot.
- `remaining-apis.md`: complete updated handoff with requirements and instructor flow appended.

Commands: `npm --prefix web run audit:api`, `npm --prefix web run audit:api:expanded`, and `npm --prefix web run audit:docs`. The contract-diff command uses the saved snapshot as baseline; pass `-- --update` only when deliberately advancing that baseline. Response validation is `python web/scripts/audit-response-schemas.py` with Python `jsonschema` installed in an isolated environment.

## Follow-up: tutor registration and course creation

The latest recheck still reports **367 operations, no contract changes, 41/41 matched checks, 67/67 expanded checks and 70/70 response-schema checks passing**. These are public responses and anonymous authorization checks, not evidence of authenticated instructor operations.

- `POST /v1/auth/signup` with `termsAccepted: false` returned **422**. This was a deliberate non-creating validation check with a generated `example.com` address; it did not create an account or test email delivery/verification.
- Anonymous `POST /v1/instructor/courses` returned **401**. No draft was created or published.
- The documented public signup still creates a **learner**, with no caller-selected role. The request schema rejects unspecified properties and has an optional `inviteToken`.
- Instructor access is documented through an invitation or an existing authorized instructor account. No public instructor application, self-enrollment or promotion operation was added.
- Draft creation requires `instructor+create_courses`. Course creation, uploads, review submission and publication remain **unverified** without a legitimate instructor account or invitation and email verification access.
- Catalogue courses/categories and help articles remain empty. Terms and privacy remain placeholder/test content.

A request for an instructor test account or invitation is pending. Do not classify tutor onboarding or course delivery as end-to-end ready on the basis of these anonymous checks. Evidence for the two non-creating POST checks is in `web/docs/api-registration-course-audit.json`.

The production website's proxy, anonymous workspace guards and invalid-playback checks also passed. The live `/signup?as=teach` form was checked in a browser: Google sign-in is present after client hydration, and the page explicitly says registration does not enable teaching access. The old raw-HTML Google-button assertion produced a false failure for the client-rendered signup page; the script now checks that page's HTTP response and leaves its rendered controls to the browser check. The live `/teach/start` page confirms that instructor access requires a separate invitation.
