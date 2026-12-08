# Instructor onboarding and course publication — web flow

> **December 8, 2026:** live class and payment statements below are out of date. See the December 8 update at the top of [remaining-apis.md](remaining-apis.md).

**Current authority:** live OpenAPI contract, version 1.0.0. See [requirements-status.md](requirements-status.md) and [remaining-apis.md](remaining-apis.md). The role-acquisition policy is not decided by the existence of an Instructor role in the requirements.

## Entry points

- Visitor: **Teach → Start teaching** (`/teach/start`). The page explains setup and the course-building steps.
- Existing authorized instructor: sign in using email/password or configured Google sign-in, then land in `/instructor`.
- Invited instructor: secure email link `/join/{token}` → actual invitation preview → name/password or configured SSO mode → explicit terms acceptance → real `AuthResult` → correct role workspace. Invalid/expired/revoked/accepted tokens must display backend rejection; there is no role bypass.
- New public visitor without an invitation: regular signup still creates a learner. The setup page explicitly explains that teaching enrollment is not available yet. **Do not present this as successful instructor registration.**

## Decision still required

Choose either (a) self-service instructor account/workspace, with separate course publication review, or (b) an instructor application/approval flow. The stakeholder previously deferred this decision. The contract currently provides neither public pathway. Required before enabling it:

- Approved request/response schema for account intent or applications.
- Existing learner upgrade behavior, Google new accounts (Microsoft is not currently offered in the web UI) and verified email handling.
- Actual not-started/submitted/pending/approved/rejected states if applications are chosen.
- Server-created role and explicit instructor permissions; refresh existing sessions after grant/revocation.
- User-facing notification and next action. Do not require ordinary visitors to discover an administrator's internal workflow.

## Build a course

1. **Teaching profile:** `/instructor/profile` → `GET/PUT /me/instructor-profile`; full name, headline, biography and website. Existing profile links are preserved.
2. **Create draft:** `/instructor/courses` → `POST /instructor/courses` → new course UUID route.
3. **Basics:** title, subtitle, summary, about, level, public category, language and learning outcomes → `PATCH /instructor/courses/{id}`. Instructor tag lookup/picker remains a contract/UI gap; do not call admin-only taxonomy APIs as an instructor.
4. **Curriculum:** add modules and lessons; move a module up using documented reorder; save lesson title, preview/publication flags and board notes. Full lesson/module rename/delete/move/reorder controls still need expansion.
5. **Media and resources:** authorized upload session → real signed single/multipart transfer → complete → check processing → attach uploaded video/document/resource or course thumbnail. Do not attach failed/pending processing as ready. Cloud storage must permit upload CORS and expose multipart ETags. Cancelled/orphan uploads need expiry/cleanup policy; cross-visit resume is not implemented.
6. **Quiz:** settings (pass mark, time/attempt limit, shuffle); create/edit multiple-choice, true/false and short-answer questions, correct answers, points and explanations. Empty accepted short-answer set means manual grading. Reordering/deletion and manual short-answer grading UI still need expansion.
7. **Assignment:** instructions, local due date/time serialized to ISO, maximum score/attempts and plagiarism-check setting. Provider processing/results and full rubric editing remain pending.
8. **Pricing:** free price `0` or real currency/amount; optional real list price and promo percentage/code. Values are sent in the documented minor units. Full expiry/use-limit editor remains pending; existing limits are preserved when saving other fields.
9. **Publish checklist:** show every backend checklist item and readiness count. Fix buttons open the proper studio tab. Submission is disabled until the server says `canPublish` and while already in review/published.
10. **Submit:** `POST /instructor/courses/{id}/publish` requests review, not unconditional public publication. Backend checks ownership, explicit create_courses permission and course readiness.
11. **Admin review:** request changes with reason or approve. Instructor sees `reviewNote` and course status; approved public course appears in catalogue. Test the actual full round trip.
12. **Teaching operations:** learners/grading/announcements/discussions/live-session lists use real scoped APIs. Assignment grading controls exist. Full announcements, messages, live-session/attendance, report exports, skill-check sign-off and certificate-template editor are still required.

## December 6 live-class and file-link contract changes

- `/config` now reports Zoom connected and selected by default. This is a configuration signal, not proof that a real class/host/recording works.
- Scheduling and rescheduling may return 409 `no_live_host_available`; explain the conflict and let the instructor choose another time or an available configured host. Preserve the required idempotency key when retrying an ambiguous create request.
- `JoinInfo` can now include `embedUrl` for an in-page Zoom Meeting SDK join. Its one-time response is `EmbedInfo` and contains credentials. Do not log/cache/persist SDK signatures, passcodes, registrant tokens or ZAK. Native external join remains separate from optional browser embedding.
- The instructor share-link endpoint returns **`shareUrl`**, not `url` or `joinUrl`. The native instructor client's field mismatch was corrected during the audit. A shareable class/app link must not be a moderator's one-time provider credential.
- Protected file-link issuance now points to signed file routes for lesson resources, certificate PDFs/previews and exports. Unsigned requests are rejected; valid owner/enrollment access and expiry/replay tests still require authenticated records.
- Public instructor self-registration/application remains absent from the contract. These live-class additions do not grant instructor roles.

## Permissions and tests

Every resource mutation must enforce instructor role, documented explicit permission and ownership on the backend. A frontend sidebar is not authorization. Never accept another instructor's course/module/lesson ID merely because a user can edit the URL. Test learners, anonymous users, wrong instructors, revoked permission and changed course states.

No role accounts or backend source were provided during this work. The new screens compile and can show real service failures, but their transactional production behavior is **not verified** until the acceptance journeys run with real accounts and services.
