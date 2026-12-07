# Backend handoff — authenticated readiness check, December 7, 2026

Scope: yizelearn website, learner/instructor/admin workspaces and related native apps. This report distinguishes observed backend failures from missing frontend work and untested functionality. No credentials or session tokens are included.

## Verified with the supplied admin account

- Real email/password login returns HTTP 200 and an authenticated, verified admin user.
- The production website logs in and opens `/admin`, showing actual API metrics.
- 67 documented static GET routes checked using the real admin session. All 26 admin dashboard/list endpoints returned 200. Empty collections do not demonstrate mutation or detail workflows.
- Instructor APIs return 403 for this admin. This is role enforcement, not proof that instructor routes are broken. Do not bypass it or promote the current account solely to run a test.
- No course, invitation, payment, refund, user role or integration configuration was changed during the audit.

## Confirmed backend/deployment blockers

| Priority | Area | Exact evidence | Required backend action / acceptance |
| --- | --- | --- | --- |
| P0 | Push notifications | Authenticated `GET /v1/me/beams-token` returns 503 `service_unavailable` | Configure the Beams instance and server signing credentials. Return a valid JWT for the current user; reject another user's `user_id`. Supply the public instance ID and platform setup instructions. Test delivery and logout/account-switch isolation. Frontends currently have Channels clients, which do not implement Beams push. |
| P0 for paid courses | Payments | `GET /v1/admin/integrations` reports `payments: not_set_up`; admin attention says payments are not set up | Configure Paystack and webhook verification. Verify checkout creation, payment confirmation, idempotent webhook processing, enrollment, receipt and refund status in a payment test environment. Do not charge a real card as a smoke test. |
| P0 for tutor demonstration | Instructor access | Public signup contract creates learners; the provided account is admin; no instructor invitation exists | Provide an authorized instructor test login or send an invitation to an approved test email. Verify acceptance, email delivery and `create_courses` permission. If public instructor applications are required, agree the policy and document/implement that workflow. |
| P0 for discoverability | Taxonomy and course content | Categories, tags and courses are empty | Populate approved categories/tags; create and review an actual test course through the instructor/admin flow. Published public pages must expose the approved course and curriculum. Do not substitute fabricated records. |
| P1 | Help and legal content | Help articles are empty; previous public legal checks returned placeholder/test wording | Publish useful help articles and approved terms/privacy content with correct versions used during signup. |
| P1 if required for launch | Institutional SSO | Integration status `sso: not_set_up` | Configure an agreed institutional provider and exercise discover/login/account linking. Keep ordinary email/password access working. |
| P1 if required for launch | SCORM/xAPI | Integration status `scorm_xapi: not_set_up` | Provide supported versions, import/export contracts and an actual package/statement interoperability test. A status record alone is not implementation. |
| P1 if required for launch | Plagiarism detection | Integration status `plagiarism_checker: not_set_up` | Choose/configure provider, document submission/result/webhook contracts and verify assignment result ownership. |
| Optional alternative | BigBlueButton | Integration status `bbb: not_set_up` | Configure only if required. Zoom reports connected; verify a real authorized host/session/join flow before claiming live sessions work. |

Zoom and `email_sms` report connected. These are backend status values, not an actual email, SMS or live meeting delivery test.

## Instructor course acceptance journey — still requires instructor credentials

1. Invite an instructor using `POST /v1/admin/invitations`, then verify invitation preview/acceptance and role permissions. Invitations transmit email and grant access; use an approved recipient.
2. Read/update `/v1/me/instructor-profile`.
3. `POST /v1/instructor/courses` with a title must return a draft UUID; read/edit the owned course.
4. Create modules/lessons, attach real media through signed upload/complete/processing operations, and verify playback/resources with an enrolled learner.
5. Create quizzes and assignments, edit pricing and learning outcomes, then read `/v1/instructor/courses/{courseId}/publish-checklist`.
6. `POST /v1/instructor/courses/{courseId}/publish` submits for review. This is not unconditional publication.
7. An administrator reviews/requests changes/approves; the course becomes discoverable only after the required decision.
8. Test enrollment, progress, submission, grading, certificate issuance and public verification with separate authorized test roles.

## Frontend work — do not assign these as missing backend routes

- The web uses the actual API and role guards. Admin login, dashboard and invitation-list rendering were browser verified.
- Web admin attention used nonexistent `detail` instead of documented `subtitle`, producing a stray dash. Fixed locally.
- Web integration rows had no drill-down because integrations use `key`, not `id`. Added key-based links and a live connection detail panel, including configured/enabled status and credential-presence flags. No credential values are exposed or edited.
- Native admin still uses `https://api.example.com/v1`, obsolete code-based auth routes and a development mock login. Its main data store is seeded and actions mutate local state. It requires a real password/MFA auth integration and per-screen data/mutation migration. Changing the base URL alone is insufficient. Use the authenticated website for the current real-API presentation.
- Pusher Channels installation is not Beams integration. Add the appropriate Beams web/native clients and required service-worker/platform configuration after the backend provides the instance configuration.
- Do not mark empty admin tables as broken endpoints, or expected role-based 403 responses as server failures.

## Additional requirements not established by this check

Instructor tag lookup, general course prerequisites, audio lesson support, achievement badge awarding, SCORM/xAPI import/export, SMS delivery, advanced administration controls and frontend coverage remain governed by `requirements-status.md` and the detailed inventory in `remaining-apis.md`. They need documented contracts or implementation/acceptance evidence; this audit does not invent routes for them.

## Evidence

- `web/docs/admin-authenticated-api-audit.json`: statuses/counts only, no user records or tokens.
- `web/docs/admin-response-schema-audit.json`: authenticated admin response schema validation.
- `remaining-apis.md`: full existing endpoint/requirements handoff; this report supersedes its older unauthenticated readiness summary.

Authenticated write operations, role changes, financial transactions and instructor course publication were not performed. Backend source/deployment access was not supplied, so server configuration cannot be repaired from this frontend workspace.

## Instructor registration and empty admin pages — explicit product gaps

- There is no public instructor registration/application flow. A learner cannot currently apply for teaching access from their account. Backend must agree and deliver invitation-only onboarding or a documented public application/approval flow; ordinary signup must not silently grant instructor privileges.
- There is no documented direct `POST /admin/users` creation operation. The existing supported way to add users is `POST /v1/admin/invitations` with `email`, `role` and optional `message`, followed by invitation acceptance. Backend must ensure instructor invitations deliver, assign the requested role/permissions correctly and handle an email that already belongs to a learner without leaving the person unable to become an instructor. Document the existing-account transition and its errors.
- The web People page previously lacked an Add user action despite the separate invitation page. The frontend now exposes Add user directly on People, with Student/Instructor/Institutional manager/Administrator selection and a real invitation request; this is an invitation, not immediate account provisioning.
- Empty admin tables need actionable guidance. Frontend now explains course submission, payment configuration, refunds, certificates, support and audit-log origins instead of showing the same generic empty message. Overview links surface adding users/instructors/categories. These controls cannot manufacture server records.
- The backend returned an empty audit-log list despite authentication activity. Confirm which critical actions are in scope and verify writes, role changes, invitations, reviews, refunds and integration changes generate attributable audit entries. Empty data alone does not prove logging is broken.
- Remaining administration UX is incomplete: role/permission editing, suspension/restoration, bulk actions, invitation resend/revoke, taxonomy editing, support replies and integration configuration need operation-by-operation frontend coverage and authenticated acceptance testing. Do not label absent frontend controls as missing API routes when the contract already has them.

## Paystack test configuration supplied

Public test key: `pk_test_4c577d7c3247643fb97aacf5d9daf6a6dff2d161`.

The documented `PUT /v1/admin/integrations/payments` request requires both `publicKey` and `secretKey` (`PaystackConfigInput`). Configure the matching test secret directly in the backend's secure configuration; do not commit it or expose it in frontend variables. The public key alone cannot finish payment setup.

The website currently follows the backend-provided `payment.next.authorizationUrl` for hosted checkout. It does not initialise Paystack inline or read a frontend public-key environment variable. Keep payment amounts, order ownership, provider initialisation and webhook verification on the backend. No configuration mutation, integration activation or payment was performed for this key update.
