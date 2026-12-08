# yizelearn web app — requirements and release readiness

> **December 8, 2026:** live class and payment statements below are out of date. See the December 8 update at the top of [remaining-apis.md](remaining-apis.md).

This is the implementation checklist for the supplied platform requirements. **It is not a declaration that the platform meets all requirements.** The repository contains the web client and other application code; we do not have the backend repository, production infrastructure or authorized test identities for the four roles.

**December 6 evidence:** the original 41 route/status checks and expanded 67 checks now pass; 70 sampled JSON responses match the contract. This closes the previous anonymous route-response mismatch finding, not the authenticated end-to-end acceptance requirements. The contract now has 367 operations, adds Beams tokens and signed file/live-join links, and reports Zoom connected as the default provider. Catalogue/help article content remains empty and legal copy remains placeholder.

Read alongside [remaining-apis.md](remaining-apis.md) for endpoint/payload details and [instructor-flow.md](instructor-flow.md) for instructor onboarding and publishing. The public website is **https://yizelearn.com**. All examples and status statements below refer to the **web app**.

## Status meanings

- **Web implemented; E2E pending:** a real API-backed web path exists. It is not verified as working with real authenticated records or production providers yet.
- **Partial:** some screens or operations exist; named functionality is still missing.
- **Missing / contract gap:** there is no complete web feature and/or no adequate documented backend contract.
- **Infrastructure / assurance:** source inspection and a successful build cannot establish this requirement. An accountable service owner must provide test evidence.

## Functional requirements

| ID | Supplied requirement | Current web position | Remaining delivery / acceptance evidence |
| --- | --- | --- | --- |
| UM-01 | Register by email or third-party providers including Google and Microsoft | Web implemented; E2E pending for email verification, provider redirect + PKCE, reset and MFA. Google uses the documented federated start/exchange. Microsoft sign-in has been removed from the web UI at stakeholder request; its documented API capability is not currently offered. | Deploy and configure Google; enable any additional provider only when explicitly requested and configured, allow production origin/callback, test verification, cancellation, state mismatch, replay and role landing. Personalized Google button is a separate GIS credential contract gap documented in the handoff. |
| UM-02 | Student, Instructor, Administrator, Institutional Manager roles | Web implemented role routing: `learner → /dashboard`, `instructor → /instructor`, `admin → /admin`, `manager → /manager`. Invitation acceptance handles the backend-issued role. | Backend enforcement for every operation. Student is the user-facing name for API role `learner`. Instructor self-registration versus approval remains a product decision; public signup must not silently grant a role. |
| UM-03 | Edit profiles and personal information | Partial: learner account editor and instructor teaching profile editor. | Validate persistence, identity refresh, avatar upload/removal, profile links, notification preferences and security/session controls. |
| CM-01 | Create, edit and publish rich courses with video, audio, files and assignments | Partial: course studio supports basics, categories, learning outcomes, modules, lessons, video/document/resource uploads, quiz and assignment builders, pricing and review submission. | Test real media processing and publication. Audio lesson type is **absent** from documented LessonType (`video`, `document`, `quiz`, `assignment`); agree contract and player/editor behavior. Complete rename/remove/reorder/move controls, archive/unpublish handling and rich text if required. |
| CM-02 | Categories and tags for discovery | Partial: categories and search are API-backed; course basics can select real categories. Existing tags are contract data. | Instructor-accessible tag lookup is missing; only admin tag endpoints are documented. Deliver permitted taxonomy lookup and tag picker/editor; populate approved content management, animation and nontechnical categories with real content. |
| CM-03 | Prerequisites and drip scheduling | Partial: cohort course release can be all-at-once or one-module-a-week. Backend also documents custom module-date schedules. | Complete custom-date editor. Course prerequisites and general per-enrollment drip rules need explicit schemas, eligibility validation, unlock/error states and authoring UI; do not confuse cohort release with all prerequisite requirements. |
| EA-01 | Browse and enroll in free and paid courses | Partial: real catalogue, cart/order flow and enrolled-learning views exist. | Execute free-enrollment and paid checkout journeys. Test unavailable course, already enrolled, pending/failed payment and webhook-driven enrollment. Confirm free-course acquisition in production. |
| EA-02 | Restrict materials to enrolled learners | Web implemented guards; enforcement unverified. | Backend must protect lessons, manifests/segments, documents, resources, assessments and signed download links. Public previews must be explicitly eligible, not a general bypass. |
| EA-03 | Administrator bulk enrollment for institutional cohorts | Partial: admin/manager cohort workspace, course assignment, CSV upload, import preview/status and all-valid-row commit. | Test validation/commit atomicity, errors, ownership and duplicate records. Complete correction/resume, template download and valid-only import UX; add bulk admin enrollment outside cohorts. |
| LE-01 | Video, interactive quizzes and assignments | Partial: learner video/HLS and assessments, plus instructor content/assessment setup. | Test real media, cookies/CDN behavior, timed quiz attempts, auto/manual answer types, submission attachments and attempts. File attachments in learner assignments still need full web integration. |
| LE-02 | Track and visually display progress | Web implemented; E2E pending. | Verify lesson completion and server-derived totals, resume position and cohort/course progress against persisted records. No invented streaks or percentages. |
| LE-03 | Discussion forums and in-course messages | Partial: instructor question listing exists; conversation/message endpoints are documented. | Complete learner/instructor thread views, replies, read state, attachments, pagination and scoped recipients. Listings alone do not meet this requirement. |
| AG-01 | Automatic quiz grading and manual assignment grading | Partial: quiz settings/questions and learner attempts/results; assignment grading score/feedback. | Verify scoring for all question types, short-answer/manual grading, retakes, max-score and rubric constraints. Complete rubric editing and short-answer grading UI. |
| AG-02 | Instructor grades and feedback | Web implemented for assignment score/feedback; E2E pending. | Test author ownership, role permission, grade visibility and grade correction policy. |
| AG-03 | Plagiarism detection | Partial: assignment builder can save plagiarismCheck. | Configure provider, jobs and failure/retry states; show similarity results and instructor review. Saving a checkbox does not prove detection was performed. |
| MD-01 | Searchable/filterable course catalogue | Web implemented; E2E pending with populated data. | Test search, taxonomy, prices, levels, sort and cursor pagination on real datasets; keep empty/error distinct. |
| MD-02 | Course previews and wishlists | Web implemented; E2E pending. | Test signed-out eligible preview and authenticated wishlist add/remove across tabs. |
| MD-03 | Learner course ratings and reviews | Partial: actual ratings/reviews are displayed. | Add authoring/edit/delete controls using own-review endpoints, enrollment eligibility, moderation and aggregate recomputation. |
| CO-01 | Course and platform announcements | Partial: instructor announcement listing, notifications and documented admin announcement endpoints. | Complete send/schedule/edit/audience UI, platform announcements, delivery workers, unread/read and retry behavior. |
| CO-02 | Student–instructor messaging | Missing complete web conversation flow. | Implement real conversation and message views/mutations, ownership and recipient scope, pagination, moderation and attachment flow. |
| CE-01 | Customizable completion certificates | Partial: actual verification, owner PDF download and branded certificate view. | Complete template editor, permitted logos/signatures/style inputs, actual issuance/PDF worker, backend eligibility and instructor sign-off. Templates cannot bypass certification rules. |
| CE-02 | Badges and shareable certificates | Partial: certificate verification/sharing URLs; admin badges list exists in contract. | Define achievement earning rules, learner badge response/display and sharing. Admin list alone does not implement badge awarding. |
| PA-01 | Third-party paid-course gateway | Web implemented redirect/bank instructions and order status; E2E pending. | Prove provider credentials, verified webhooks, idempotency, order/enrollment consistency, failure recovery and reconciliation. |
| PA-02 | Promo codes and receipts | Partial: checkout promo validation, instructor pricing/promo editor and documented receipt endpoints. | Test eligibility/expiry/currency, max-use race conditions and actual receipt generation/download; complete receipt UI. |
| RA-01 | Admin/instructor engagement, grades and completion analytics | Partial: actual dashboard metrics/charts and cohort completion. | Complete filters, grade/engagement reports, export jobs/download/retry; test row-level scope and aggregation accuracy. |
| AD-01 | Admin user/course management with bulk actions | Partial: lists/detail views, invitations/categories, course review actions and cohorts. | Full user role/suspend/session tools, safe bulk operations, pagination, validation and partial failures. Requires configured permissions and sensitive-action step-up. |
| AD-02 | Role-based permissions | Web role gates implemented; backend authorization unverified. | Test every x-permissions rule, ownership and cohort scope; stale/revoked roles must not retain access. Hidden UI is not a security control. |
| AD-03 | Audit critical system actions | Partial: admin audit list/detail UI and contract. | Backend must create immutable attributable audit entries for actual mutations; verify actor, timestamp, request correlation, redaction and retention. |

## Nonfunctional requirements

| ID | Supplied requirement | Current position | Required measurable acceptance |
| --- | --- | --- | --- |
| NF-01 | Responsive desktop/mobile | Responsive public pages and workspace shells; E2E pending on content-rich screens. | Test agreed device/viewport/browser matrix, long translations/names, keyboard opening, file picker, media and payment returns. No horizontal overflow or inaccessible clipped actions. |
| NF-02 | WCAG accessibility | Accessibility work exists; **no conformance claim**. | Agree WCAG version and level (proposed target: WCAG 2.2 AA), perform automated and manual keyboard/screen-reader/contrast/zoom/reduced-motion audits, fix and document exceptions. Automated checks alone are insufficient. |
| NF-03 | HTTPS/SSL | Canonical site and API origins use HTTPS; upload helper rejects nonlocal insecure destinations. | Verify valid certs/redirects, HSTS decision, no mixed content across media/webhooks/providers and correct secure session/cookie configuration. |
| NF-04 | GDPR/CCPA privacy compliance | Privacy/legal/support API integration exists; **compliance is not established**. | Responsible owner/legal review: applicability, approved notices, consent behavior, data inventory, processors, access/export/deletion, retention, breach response, DSAR authorization and audit evidence. Complete account/admin privacy screens. |
| NF-05 | Scale to X concurrent users | **X is unspecified and no load test evidence exists.** | Stakeholder must approve peak concurrent learners, active video streams, request mix, file size, bandwidth/regions, p95 latency/error budgets, recovery objectives and test duration. Set pass/fail thresholds before testing; do not substitute an invented capacity number. |

## Integration requirements

| ID | Supplied requirement | Current position | Remaining work |
| --- | --- | --- | --- |
| IN-01 | Institutional SSO APIs | Generic federated provider `sso` and SSO configuration contracts exist. | Complete institution/domain discovery and web sign-in UX, SAML/OIDC configuration, claim/role mapping, revocation, invitation and scope tests. |
| IN-02 | SCORM/xAPI import/export | **No matching complete contract found in current OpenAPI. Not implemented.** | Define supported SCORM versions/packaging, xAPI statements/LRS, import validation/jobs, sandboxed content hosting, launch/runtime completion mapping, export permissions and failure/retry UI. Security review required before rendering uploaded packages. |
| IN-03 | Email, SMS and live tools such as Zoom | Partial: email verification/reset workflows and live provider/session APIs exist. | Zoom is now reported connected/default by /config; real session creation/join/attendance/recording/webhooks still need testing. Integrate the newly documented Beams token/device flow; existing Channels clients are a different integration. Configure email delivery and any required SMS contract/provider. No claim of SMS integration merely because email works. |

## Maintenance and support

| ID | Supplied requirement | Current position | Remaining work |
| --- | --- | --- | --- |
| MS-01 | Help centre and ticketing | API-backed guide/help search and learner tickets/replies. | Help routes are now available anonymously; publish approved articles, test tickets and attachments, complete admin moderation/replies and retention. |
| MS-02 | Feature requests and bug feedback | Web feedback form at `/dashboard/feedback`, using `POST /feedback`. | Test server persistence, consent-to-contact and triage; implement admin feedback review workflow if required. |

## Technical environment and operational assurance

| ID | Supplied requirement | Current evidence | Required delivery |
| --- | --- | --- | --- |
| TE-01 | Modular monolith, later microservice migration possible | Web client is modular; backend source is unavailable. **Backend architecture cannot be verified.** | Backend owner supplies module boundaries, dependency rules, service interfaces, transaction/job ownership and deployment diagram. Do not split into microservices solely to satisfy this note. |
| TE-02 | PostgreSQL/MySQL and cloud media storage | API describes persistent records, uploads and media workers. **This is not database/storage evidence.** | Confirm actual relational database, migrations, constraints/indexes, backups/restore, object permissions, signed URLs, retention and worker operation. |
| TE-03 | Deployable on virtual servers or containers | Next.js web production build works; live deployment uses Vercel. Backend runtime unknown. | Provide production start/runbook, env/secrets inventory, deployment artifacts/container if required, health/readiness, worker startup, migrations, rollback, logs/metrics and backup recovery evidence. |

## Instructor flow and unresolved policy

The requested role requirements establish that Instructor exists; **they do not specify how a new public visitor obtains that role**. The published API supports staff invitations and learner public signup; it does not document self-service instructor registration or applications. The earlier product question (immediate instructor workspace versus approval) remains unresolved. The web must not send an undocumented `role` to signup or grant teaching access based on a URL/localStorage flag.

The new `/teach/start` explains setup and routes actual instructors to their profile/studio. Invited instructors use `/join/{token}`. If public instructor onboarding is approved, the backend must publish a compatible account-intent/application contract and the frontend must implement its real states. Publication review remains separate from role onboarding.

## Release evidence required

1. Four real test identities through a secure channel; never commit passwords/tokens.
2. Unauthorized, wrong-role, cross-instructor and cross-cohort denial tests.
3. Instructor invite → profile → draft → media/assessment/pricing → checklist → review → admin decision → public course.
4. Learner discovery → free/paid enrollment → protected playback → quiz/assignment → grade → certification → PDF/verification.
5. Manager scoped cohort → validated bulk learners → assigned course/release schedule → real progress/report.
6. Provider and failure journeys, mobile/accessibility audit and approved load/privacy/operations evidence.
7. Each remaining row assigned to backend, frontend, infrastructure or product owner with a concrete acceptance result. Passing build/lint does not close these rows.
