# Remaining APIs — backend handoff for the yizelearn WEB APP

## Update — December 9, 2026

**Where this section differs from anything below, this section is current.**

### Instructor sign-up is built (live on the API and the website)

- A signed-in learner opens `/teach/start`, fills in the application (headline, what they want to teach, experience, optional link) and sends it. The site shows "Your application is with our team" afterwards. Signed-out visitors are told to create an account first, then apply.
- Admins review at `/admin/instructor-applications` (in the admin menu): approve or reject, with an optional note that is emailed to the applicant. Approving sets the role to `instructor`, fills the instructor profile from the application and ends the person's sessions, so they log in again to see the teaching workspace. A rejected person sees the note and can apply again.
- It is application plus approval, not open self-service, on purpose: instructors can schedule live classes and create courses. It can be relaxed later by approving automatically.
- API: `GET` and `POST /v1/me/instructor-application`; `GET /v1/admin/instructor-applications`; `POST /v1/admin/instructor-applications/{applicationId}/approve` and `/reject`. New error code `application_pending` (409). Invitation-based instructor sign-up still works.

### Content on production

- Course categories now exist: Content management, Animation, Communication, Leadership, Customer service, Business writing.
- Help: six **draft** articles exist (booking and joining a live class, refunds, upload limits, contacting support, applying to teach, lesson video files) plus a "Teaching on yizelearn" help category. They are drafts so nothing public changes until the owner has read them. There is no help screen in the admin menu yet; publishing is `PUT /v1/admin/help/articles/{articleId}` with `published: true`.
- Still empty, on purpose: **courses** (instructors create them; no made-up courses), **tags** (no approved list; instructors have no tag lookup route yet, which is a contract gap), and the **terms and privacy text** (placeholders until the owner supplies approved wording).

### Push notifications: Firebase (FCM) is live on the server

The team uses Firebase for push (as [ADR-014](../docs/01-architecture/adr/014-push-fcm.md) planned). The sender is built and deployed (backend `c1f6b8d`), and the server has the Firebase service account key, so **the backend side is done**. It replaces the Pusher Beams note of 2026-12-06: `GET /v1/me/beams-token` and the Beams settings no longer exist.

How it works: a device registers its Firebase token with `POST /v1/me/devices` (`platform` is `ios`, `android` or `web`; `DELETE /v1/me/devices/{deviceId}` removes it). When a notification is created, the worker sends a push to every device of that user whose session is still signed in; signing out stops pushes to that device. Tokens Firebase says are dead are removed automatically. Nobody gets a push until a client registers a token, so what is left is on the clients:

- **Website:** Firebase web config, a VAPID key pair (Firebase console → Project settings → Cloud Messaging → Web Push certificates), and a `firebase-messaging-sw.js` service worker. After the user allows notifications, send the token to `POST /v1/me/devices` with platform `web`, and delete it on logout. The tap link is already in the push payload.
- **Apps:** `google-services.json` and `GoogleService-Info.plist`, and the Apple APNs key uploaded in the Firebase console so iOS works.
- **First end-to-end test:** register a real token from the website, then trigger any notification (for example, grade an assignment) and watch it arrive.

> **Latest December 9 update:** instructor application/approval APIs are now documented, six categories exist and audit logs have records. Push has moved from Beams to Firebase FCM device registration; frontend migration and actual delivery verification are required. See `api-recheck-2026-12-09.md` for the current issue/action list. Earlier missing-instructor-route/empty-category statements below are historical.

> **December 9 live recheck:** see [api-recheck-2026-12-09.md](api-recheck-2026-12-09.md). Admin login and 26 static admin reads succeed; Beams has been removed and replaced by Firebase device registration. Payments/Zoom/email report connected. Public course content and instructor test access remain outstanding. These findings supersede older readiness summaries below.

## Update — December 8, 2026

**Where this section differs from anything below, or from backend-readiness-2026-12-07.md, this section is current.**

### Live classes: Zoom today, BigBlueButton built, choice pending

**Zoom today:** the connected account is on the **free Basic plan**, so every class stops at **40 minutes** and one class can run at a time. Do not run real classes until this is resolved. Options are Zoom Pro (one licence per teacher; teachers may not share one without Zoom's written approval, and the backend needs a change before a second teacher) or our own BigBlueButton server. Cost comparison: `deploy/bigbluebutton.md` in the backend repository. **Awaiting the project owner's decision.**

**BigBlueButton status:** built and deployed, but **no BigBlueButton server is connected yet**. `/v1/config` still reports `zoom` as the default, so new classes use Zoom until one is connected. Classes scheduled before the switch must be rescheduled. It has been tested against a stand-in, **not a real BigBlueButton server**; in-page video in particular is unproven.

**Server:** BigBlueButton needs its own machine: Ubuntu 24.04, 8 cores, 16 GB RAM, 500 GB disk with recording (50 GB without), 250 Mbit/s. The API server (2 vCPU, 2 GB RAM) cannot run it. Setup steps: `deploy/bigbluebutton.md` in the backend repository. To connect it, an admin saves `serverUrl` and `sharedSecret` on the `bbb` integration (`PUT /v1/admin/integrations/bbb`), then calls `POST /v1/admin/integrations/bbb/test-and-enable`. Both calls need `X-Step-Up-Token`.

**Client rules once connected:**

- Endpoints and request shapes are unchanged. `provider` is `bbb`.
- The instructor's join opens the room. A learner's join returns 409 `join_not_open` unless the instructor is in the room, so offer "try again".
- Open `joinUrl` as given, in a new tab or in an iframe with `allow="camera; microphone; display-capture; fullscreen; autoplay"`. There is no `embedUrl`.
- Ask for a new link on every join. Do not store or share it. The room closes 5 minutes after the instructor leaves, and old links stop working.
- By default 5 classes can run at overlapping times; beyond that, scheduling returns 409 `no_live_host_available`.
- Attendance is read from the room about once a minute. **Recordings are not playable in yizelearn yet, with either provider.**

**Website screens added** (live now):

- Learner, `/dashboard/live`: book, join the waiting list, cancel and join.
- Instructor, `/instructor/live-sessions`: schedule, start, end, cancel and see who booked.
- Still to build: rescheduling, recordings and skill-check sessions. The native apps were not changed or checked.

### Payments

- Paystack **test** keys are set; the admin integrations list reports `payments` as `connected`.
- Allowed payment return addresses: `https://yizelearn.com/`, `https://www.yizelearn.com/`, `yizelearn://`.
- Fixed: an unfinished Paystack payment now stays `pending`, reading an order checks it with Paystack, and the website shows the order that was paid for on return.
- Still to do: set the Paystack test webhook URL to `https://16-170-53-222.sslip.io/v1/webhooks/paystack`, and run a full purchase on the live site (there is no course to buy yet).

### Making someone an instructor

- **New email address:** `POST /v1/admin/invitations`.
- **Existing account:** an invitation returns `user_exists`. Use `PATCH /v1/admin/users/{userId}` with `{"role":"instructor"}` and the header `X-Step-Up-Token` (from `POST /v1/auth/step-up`). The user is signed out and signs in again with the new role.
- **Public instructor sign-up or application:** not built. It needs a decision: invitation only, or application and approval.

### Still open

| Item | State today | Needed |
| --- | --- | --- |
| Content | Six course categories and six draft help articles exist; no tags or courses | A first course and an approved tag list; publish the help drafts |
| Help and legal | No help articles; terms and privacy are placeholder text | Approved wording |
| Push notifications | Server side done: Firebase sender deployed with the key. Nothing registers a device token yet | Website: Firebase config, VAPID key, service worker, `POST /v1/me/devices`. Apps: Firebase config files and APNs key |
| SSO, plagiarism checker, SCORM/xAPI | `not_set_up` | Decide whether launch needs them |
| Not built | Google ID-token route for the personalized button, instructor tag lookup, course prerequisites, audio lessons, badge awarding, SMS | Agree contracts before building |

---

> **December 8 update:** Paystack now reports connected/enabled. Beams still returns 503; catalogue/help collections remain empty. See [api-recheck-2026-12-08.md](api-recheck-2026-12-08.md) for current authenticated evidence, in-app payment changes, receipt implementation and untested purchase acceptance steps. Older payment-not-configured findings below are historical.

> **December 7 authenticated update:** See [backend-readiness-2026-12-07.md](backend-readiness-2026-12-07.md) for the presentation handoff. Real admin login and all 26 static admin GETs returned 200. Beams token issuance returns 503; payments and several integrations are not configured. Instructor endpoints correctly reject the admin role. Native admin still has placeholder auth/data and needs frontend migration. Earlier unauthenticated results below are historical evidence.


**Scope:** the public website, learner dashboard, instructor dashboard, institutional manager workspace and admin dashboard. This is not a handoff for the React Native apps.

**API origin:** `https://16-170-53-222.sslip.io`; **base path:** `/v1`; **contract version:** `1.0.0`. Live documentation: [https://16-170-53-222.sslip.io/docs](https://16-170-53-222.sslip.io/docs); machine-readable contract: [https://16-170-53-222.sslip.io/docs/openapi.json](https://16-170-53-222.sslip.io/docs/openapi.json).

**Last evidence:** `2026-12-06T15:22:18.174Z` (UTC log timestamp). These checks were unauthenticated, read-only GET requests. No account, invitation, payment, ticket or course was created. Re-run `npm --prefix web run audit:api` to refresh `web/docs/api-audit.json`.

**Requirements coverage:** [requirements-status.md](requirements-status.md) maps every supplied requirement to implementation, blockers and acceptance evidence. [instructor-flow.md](instructor-flow.md) specifies onboarding, studio and publication review, including the unresolved self-registration policy.

**December 6 recheck:** the matched 41-route audit now has **0 HTTP/status mismatches** (previously 30). Expanded checks cover 67 routes with 0 mismatches; 70 sampled JSON responses validate against OpenAPI. The contract now has **367 operations across 300 paths**. Details: [api-recheck-2026-12-06.md](api-recheck-2026-12-06.md). Authenticated transactions remain unverified.

## Pusher delivery — Beams contract versus installed Channels clients

### December 6 contract update — important distinction

The live backend now documents **Pusher Beams** through `GET /v1/me/beams-token`. The anonymous route check returns 401 as expected. This is a different product/protocol from the **Pusher Channels** clients already installed below. Installing Channels does not implement Beams device registration or background/browser push.

The new documented route accepts an optional `user_id` query value, which must equal the authenticated user's own UUID, and returns HTTP 200 JSON `{"token":"<Beams JWT>"}`. The contract says the token is scoped to that user, signed server-side and valid for 12 hours; it describes 503 when Beams is unconfigured. Authenticated issuance, identity rejection, provider configuration and actual delivery remain untested without role accounts and provider settings. Never log or persist the returned token unnecessarily.

**Next frontend/backend work for the documented Beams design:** provide the public Beams instance ID, integrate the appropriate Beams/device-push clients and website service worker where needed, obtain tokens with the current bearer session, handle permission/device registration, logout/account-switch cleanup, delivery/open deep links and iOS/Android push-provider configuration. Preserve REST notification records/read state as authoritative. No Beams SDK/service worker was installed or enabled by this documentation audit.

**Do not treat the proposed Channels auth route below as a missing endpoint in the Beams contract.** `/v1/realtime/pusher/auth` remains an optional proposal only if Channels realtime invalidation is also wanted alongside Beams. Confirm whether the product wants Beams only or both before enabling Channels or asking the backend to implement that proposal.

### Installed scope

- Main website (`yizelearn/web`): `pusher-js` **8.6.0**.
- Student React Native app (`yizelearn`), instructor app (`yizelearn-instructor`) and admin app (`yizelearn-admin`): official `@pusher/pusher-websocket-react-native` **1.3.6**.
- iOS Pod installation completed for all three apps, including PusherSwift. The existing bundled Ruby environment could not resolve CocoaPods, so installation used the available system `pod` 1.17.0.
- Android uses React Native autolinking; rebuild the apps after installing the SDK. Successful Pod installation and TypeScript checks are not proof of a complete signed native build.
- The legacy `yizelearn-admin/web` template is not the maintained public website and was not modified. The maintained web app is `yizelearn/web`.

This implements **Pusher Channels for live, in-app updates**. It does not implement OS/browser push delivery while the app is closed. Pusher Beams/FCM/APNs, device registration, notification permissions, deep-link handling and background delivery are a separate integration. Do not advertise background/lock-screen delivery as enabled.

### Frontend configuration

Website build environment (public values only):

```dotenv
NEXT_PUBLIC_PUSHER_APP_KEY=
NEXT_PUBLIC_PUSHER_CLUSTER=
NEXT_PUBLIC_PUSHER_AUTH_PATH=/realtime/pusher/auth
```

All three mobile apps use `src/realtime/config.ts`:

```ts
export const PUSHER_CONFIG = {
  enabled: false,
  appKey: '',
  cluster: '',
  authorizationPath: '/realtime/pusher/auth',
};
```

Supply the actual public app key and cluster and enable the native setting only when the backend route below is deployed and verified. Keep staging and production settings consistent across the clients and backend. The website requires a new build for `NEXT_PUBLIC_*` changes; native configuration changes require a new bundle/build.

**Never place PUSHER_APP_SECRET in a frontend environment variable, app bundle or repository.** Server app ID and app secret belong only on the backend. Public Channels keys are not login credentials.

No sample keys are enabled. With missing settings, the realtime clients stay off; REST notification views can continue to work independently.

### Optional Channels backend work — not the Beams authentication contract

The current OpenAPI has a Beams token route, but no Channels private-channel authorizer. Only if Channels is also required, agree and publish the following addition before enabling the existing Channels client configuration:

#### `POST /v1/realtime/pusher/auth`

- Access: authenticated bearer token; authorization must use the actual current user/session.
- JSON request, sent by the custom frontend authorizers:

```json
{
  "socket_id": "<Pusher socket ID>",
  "channel_name": "private-user.<authenticated-user-UUID>"
}
```

- The website calls `/yz/realtime/pusher/auth` through its existing same-origin API proxy. Mobile apps call the configured backend directly.
- Validate socket ID, channel naming, account/session validity and the exact user UUID. Only authorize the requester's own channel. A caller-supplied user UUID never establishes entitlement. Return 403 for another user's channel, 401 for an invalid/expired session and a proper problem response for configuration/service failure.
- Sign using the official backend Pusher Channels SDK and the correct server app secret. Do not accept arbitrary client-supplied signatures or expose the secret.
- HTTP 200 response:

```json
{"auth": "<public-app-key>:<server-generated-signature>"}
```

The clients use private channels, not presence or public channels. Extra presence channel data is not required. Responses must match the configured public app key. Do not return a mock signature or blanket success.

### Channel and event convention

Private channel: `private-user.<user UUID>` for each real authenticated learner, instructor, manager or admin. All of that user's apps may subscribe to the same notification channel.

Supported event names:

- `notification.created`
- `notification.updated`
- `notification.read`
- `notification.deleted`

Recommended minimal payload:

```json
{
  "schemaVersion": 1,
  "eventId": "<unique-event-UUID>",
  "notificationId": "<persisted-notification-UUID>",
  "occurredAt": "<UTC-ISO-8601>"
}
```

The current clients treat events only as **REST invalidation signals**. They do not trust the event to create a row, increment a badge, change an entitlement or mark an item read locally. Persist the real notification/read state first and emit after transaction commit, preferably using a retryable outbox. Deduplicate publication by event ID, honor notification preferences and prevent delivery to unauthorized users.

### REST remains authoritative

Ensure these existing routes actually work:

- `GET /v1/notifications?limit=20&cursor=...` → `{data, page:{hasMore,nextCursor}}`.
- `POST /v1/notifications/{id}/read`.
- `POST /v1/notifications/read-all`.
- `GET /v1/notifications/unread-count` and unread counts in `/me/home` must agree with persisted state.
- Notification records use the documented `id`, `category`, `title`, nullable `body`, `createdAt`, `read` and `target` fields.

Web notification lists and learner home counts refresh on matching events. Student, instructor and admin mobile notification screens use a common real REST feed and pagination/read mutations. The student notification screen no longer uses its old static notice list. The admin bell opens Notifications rather than Audit log.

Callbacks are coalesced over 200 ms to avoid fetching once for every burst event. Each successful private subscription also refreshes data to recover missed messages. Mobile apps disconnect when backgrounded and reconnect when foregrounded. Website focus/online recovery refetches REST data. Logout/unmount disconnects and stale callbacks cannot authorize a new account's subscription.

### Existing admin app blocker

The standalone native admin app still has a pre-existing placeholder API origin (`api.example.com`) and development mock-auth path. This integration does **not** replace the full admin authentication/data stack. Its realtime adapter refuses connections while the API origin is a placeholder, the token is a mock token or there is no real user identity. Configure real compatible admin authentication and backend data before treating this app as live.

### Security and operational acceptance

- Backend authorization rejects anonymous, expired/revoked, suspended and cross-user requests. Test all four roles.
- A logged-in user receives only their private events. Logging out, switching users, backgrounding, reconnecting and token refresh do not duplicate or leak subscriptions.
- Private-channel authorization alone does not revoke an already-open connection. Define and test server-side session/account revocation, event publication authorization and any additional Pusher user-auth/connection-termination mechanism needed for immediate revocation. That mechanism is not implemented by merely installing these clients.
- A persisted notification appears once in REST; a burst, repeated event or reconnect does not manufacture duplicates or unread counts.
- Read/read-all changes propagate to the user's other apps through committed backend events.
- Offline/reconnect gaps recover from REST/cursor data. Pusher is not the durable notification database.
- Gateway failures, forbidden channels and missing configuration must not show fake delivery success. No token, signature or notification body should be logged client-side.
- Only enable production after real account and provider tests. No live delivery test was possible without the real Pusher key/cluster and deployed authorization/publishing service.

### References

[Official React Native SDK](https://github.com/pusher/pusher-websocket-react-native), [React Native quick start](https://pusher.com/docs/channels/getting_started/react-native/), [private-channel authorization](https://pusher.com/docs/channels/server_api/authorizing-users/).


## Current delivery brief — send this complete file

**Public website:** `https://yizelearn.com`. This file is self-contained: the full requirement-by-requirement coverage and instructor flow are included in appendices A and B. Separate source files remain in the repository for maintenance, but they are not required attachments when sending this handoff.

**Current sign-in scope:** email/password and Google. **Microsoft has been removed from the web login/signup UI at stakeholder request.** Do not make launch depend on configuring Microsoft or re-enable its button implicitly. The published generic federated API can retain provider support for future agreed work.

The stakeholder reported a provider-not-configured error. Identify which provider/request produced it from server logs; this message alone does not establish that Google is configured or broken. Independently verify Google OAuth credentials, production redirect URI `https://yizelearn.com/auth/callback`, PKCE/state exchange, callback error handling, account creation/linking and role landing. An unconfigured provider must return the documented structured problem, never a mock successful login. The web now uses a clearer Google-specific unavailable message while preserving honest error handling.

**Google Search verification:** the approved frontend tag is `<meta name="google-site-verification" content="rZ8kn-cU8OiNG5_NVnxjCfj-v9o-UZqEcqaV39YpGzc" />`. This is a public site-ownership tag, **not** an OAuth client ID or secret. Do not use it as an authentication credential. Search Console verification and OAuth configuration are separate tasks; verify the deployed meta tag independently.

### Backend delivery priorities

1. Preserve the now-passing anonymous route/status behavior and prove authorized functionality, database migrations, resource scopes and worker behavior. The earlier 30 routing/auth-response mismatches are resolved in the matched anonymous audit; do not report them as still missing.
2. Prove email/password and Google sign-in, refresh/logout/MFA and invitation acceptance with real test accounts. Provide learner, instructor, manager and admin accounts via a secure channel.
3. Publish real course categories and courses; verify public detail/curriculum/reviews and preview access. Empty catalogue responses are not a populated production catalogue.
4. Make the instructor pipeline work: invitation/profile → draft → basics/category/tags → modules/lessons → signed uploads/media processing → quiz/assignment/pricing → checklist → review submission → admin decision → published catalogue.
5. Make institutional cohort ownership, CSV validation/commit, bulk enrollment, assigned course access and release schedules work for manager and admin roles. Required idempotency and permission checks must be enforced server-side.
6. Complete provider-backed checkout/webhooks/enrollment/receipts/refunds, actual assessment grading, certification eligibility/sign-off/PDF issuance and public verification.
7. Deploy help/support/feedback, communications, analytics/exports, audit logs, privacy workflows and operational integrations with explicit failure/retry states.
8. Publish missing contracts identified in the requirement matrix: instructor self-registration/application (after policy decision), instructor tag discovery, prerequisites, audio lessons, badge awarding, SCORM/xAPI and any SMS capability. Do not invent undocumented fields or silently accept role escalation.
9. Return the acceptance evidence and unresolved owners listed in this file. Many web controls remain unfinished; backend completion alone does not establish full WCAG/privacy/security/performance compliance or make absent frontend screens appear.

## 0. Homepage sections: root cause and exact backend delivery brief

### Message to the backend developer

We need the **yizelearn web app**, including its public landing page, learner dashboard, instructor dashboard and admin dashboard, working against real production services. This document is the complete handoff: endpoint inventory, request schemas, permissions, deployment failures, frontend dependencies and acceptance journeys. Do not replace missing implementations with mock responses.

**Confirmed on the latest read-only audit:** `GET /v1/categories?limit=100` returned HTTP 200 with **zero categories**; `GET /v1/courses?limit=100&sort=popular` returned HTTP 200 with **zero courses**. Help articles now return HTTP 200 with zero records; help categories return six records and support topics return seven. The full audit is in section 2 and `web/docs/api-audit.json`. Protected-route findings are anonymous checks; role-based tests are still required.

**There were two different causes of the reduced homepage:**

- The frontend removed the original section composition while removing mock content. This was a frontend regression, not a missing backend endpoint. The scroll narrative, sticky learning journey, category section, FAQ and Learn/Teach closing card have now been reconnected. These sections must remain visible even when the catalogue is empty or unavailable.
- Real category tabs, course cards, category marquee and category counts require published backend records. The old dummy catalogue, fake learner progress, made-up watching counts, sample certificate identity, fictional discount and invented career-path totals must not return.

### Which homepage content requires which API

| Homepage area | Data source / ownership | Exact delivery requirement | Empty or unavailable behavior |
| --- | --- | --- | --- |
| Hero mountain artwork, copy and calls to action | Frontend editorial content | No new endpoint is required. Links must open real web routes. | Always render. |
| Moving category strip | `GET /v1/categories?limit=100` plus cursor pagination | Real published categories with `id`, `slug`, `name`, nullable `iconKey`, and accurate `courseCount`. | Render the editorial introductory strip rather than fictional categories. |
| Course-category tabs and course rail | `GET /v1/categories` and `GET /v1/courses?sort=popular` plus cursor pagination | Real courses with matching category references; course detail and media must resolve. Only published/available records should appear publicly. | Keep the section heading and display a distinct empty or temporary-error message. |
| Sticky learning journey | Frontend editorial content and links to `/courses`, `/dashboard/courses`, `/guides`, `/dashboard`, `/verify` | No public learner-data API required. Actual learner data stays behind authentication. | Always render the editorial cards. Do not use made-up progress screens. |
| Dark category discovery cards | `GET /v1/categories` | Return real names, stable slugs and accurate published-course counts. Links filter the real course catalogue. | Keep the dark section and useful guide link visible. |
| FAQ | Frontend general guidance; factual policy content from legal/config and actual checkout | Provide approved terms/privacy, payment methods and certification policy. Do not promise weekly classes, unlimited access, every currency, instant bank settlement or a refund window unless configured and true. | General navigation guidance remains visible. No invented policy claims. |
| Learn/Teach closing card and background videos | Existing frontend assets and web links | No endpoint required for visual composition. Instructor access is assigned by authorized staff, never by a public role toggle. | Always render. |
| Footer category links | `GET /v1/categories` | Same published category source as homepage; avoid divergent names/counts. | Core navigation remains visible without category links. |
| Help panel and guides | `GET /v1/help/categories`, `GET /v1/help/articles`, `GET /v1/help/articles/{id}` | Deploy documented routes and publish approved, non-placeholder help content. The panel is a help centre, not a connected human chat. | Show a support contact link on failure. |
| Sale ribbon, timed discount, testimonials, platform counters and curated career paths | **Not currently enabled / not wired to a source** | Do not invent responses. If requested later, agree a separate public editorial contract, admin editor, consent, scheduling, currency/promotion validation and frontend integration. | Leave unsupported claims out; keep the rest of the page intact. |

### Required category and course data

Use the existing `Category`, `CategoryRef`, `CourseCard`, `InstructorRef`, `Money` and paginated response schemas in `web/docs/api-contract-schemas.json`. The complete documented operations are listed later in this file. No new `/homepage` endpoint is needed for the restored composition.

For categories, deliver actual content approved by the team, including **Content management**, **Animation**, and suitable nontechnical skill categories such as communication, leadership, customer service or business writing. Do not insert courses that do not exist merely to fill cards. Create the categories through the real admin workflow, then publish genuine courses against their IDs.

For every course card, the existing required contract fields are:

```text
id: UUID
title: string
subtitle: string | null
instructor: InstructorRef
ratingAvg: number | null (actual aggregate; null when unrated)
ratingCount: integer (actual count)
price: Money { amountMinor: integer, currency: documented ISO currency }
listPrice: Money | null (actual comparable price only)
thumbnailUrl: absolute URI | null
level: documented CourseLevel
category: CategoryRef
durationMin: integer | null
lessonCount: integer
```

Return `{data: [...], page: PageInfo}` as documented. A successful empty list is valid, but it is not a populated production catalogue. Category counts must match the same publication/visibility rules used by course search. Public list results must not reveal drafts, rejected courses or private instructor records. Avoid broken images, fake reviews, placeholder instructors and mismatched category names. Preserve nullable values and do not manufacture ratings, durations or price reductions for visual completeness.

Public course pages also need their actual curriculum, reviews and related-course routes. Verify the selected course's detail page before marking a card ready. Preview playback must obey preview eligibility; private content still requires enrollment.

### Backend delivery order for a usable web app

1. **Deployment and database:** anonymous routing now passes the checked paths. Provide deployed revision/migration/worker evidence and validate protected operations with real role identities; correct HTTP 401 alone does not prove business functionality.
2. **Identity and roles:** verify signup/email verification/login/Google callback/refresh/logout and role-scoped permissions. Provide secure test access for learner, instructor, institutional manager and admin. Never send credentials in this document or Git.
3. **Catalogue and publishing:** real categories, actual instructor course creation, assets, curriculum, checklist, review submission, admin decision and public publication. Confirm course cards and homepage category links after publishing.
4. **Enrollment and learning:** genuine free/paid enrollment behavior, lesson access, HLS playback, resource access, saved progress, quiz attempts, assignment submissions and grading.
5. **Checkout and money:** actual quote/promo validation, idempotent order creation, provider redirect or bank instructions, verified webhooks, enrollment on confirmed payment, order/receipt/refund lifecycle. Browser redirects alone must not mark an order paid.
6. **Certification:** real eligibility rules, assessment/live/signoff requirements where enabled, issuance worker, owner PDF download and public verification/revocation. No fabricated demonstration credential.
7. **Learner workspace and support:** real home feed, enrollments, profile/preferences, wishlist/cart, notifications, certificates, help articles and support ticket replies.
8. **Instructor workspace:** dashboard aggregates, owned courses, students, grading, sessions, discussions and announcements; validate ownership on every operation.
9. **Admin workspace:** dashboard/attention, users, categories, invitations, course review, payments/refunds, certificates, support, integrations and audit trails. Require explicit permission and step-up for sensitive actions.
10. **Launch evidence:** execute section 8 journeys and report every unresolved backend and frontend item separately. Do not call the whole app ready because public GETs or a health route succeed.

### Homepage acceptance checks

- With an empty database, the hero, scroll introduction, learning journey, dark category section, FAQ, closing CTA and footer remain present. Course-dependent areas show a truthful empty state.
- With a published course, the real category appears in the strip, tabs and discovery cards. The course card opens its real UUID route, with correct price, instructor and curriculum.
- With a backend outage, editorial sections remain visible and affected data areas show retry/support guidance; no fabricated catalogue is substituted.
- At mobile and desktop widths, sections remain usable, links work, and reduced-motion users can read all content without animation.
- Any future homepage CMS/promotion/path endpoint requires an agreed contract and actual frontend wiring. Adding an undocumented route alone cannot populate a component that does not request it.

**Frontend follow-up still exists:** the current category section represents course categories, not a completed curated-path product. Advanced authoring controls, sensitive admin workflows and other missing editors remain listed in section 7. Backend delivery and frontend implementation are separate acceptance responsibilities.

## Google personalized sign-in button — additional requested integration

**Requested experience:** a full-width Google button above the email form, with Google's own account avatar and “Continue as [name]” when Google recognizes an eligible returning visitor.

**Current frontend:** placement/spacing corrected; official-color Google logo; “Continue with Google”; existing authorization-code + PKCE flow through `POST /v1/auth/federated/start` and `/exchange`. No fabricated account name/avatar and no identity inferred from the email input.

**Current blocker:** the published contract supports authorization-code exchange only. `/v1/config` does not expose a Google web client ID or a Google ID-token login capability. A GIS credential is an ID token, not the authorization code accepted by `/auth/federated/exchange`. Do not pass it into the `code` field.

Required delivery, coordinated with frontend:

1. Provide the public **Google OAuth web client ID**, with authorized JavaScript origin `https://yizelearn.com` and explicitly approved development origins. Keep client secrets server-only. Preserve `https://yizelearn.com/auth/callback` for the existing redirect flow.
2. Add/document an ID-token authentication route, or version the existing exchange contract to explicitly support that credential type. **Suggested new route** `POST /v1/auth/google/credential` is a proposal, not an existing implemented or frontend-wired endpoint. Agree the exact request/response before activation.
3. Define CSRF/nonce binding for the chosen GIS integration. For a Google-hosted POST redirect, validate the documented double-submit CSRF token. For a JavaScript credential callback, define an equivalent server-issued challenge/nonce binding, strict origin handling and replay protection. Do not accept a bare unchecked JWT.
4. Verify Google's signature, allowed audience/client ID, issuer, expiry and required nonce binding with an established Google/JWT library. Use the stable Google `sub` for identity. Apply email verification, account linking, suspension and MFA policy. Do not auto-link arbitrary accounts solely on a matching email address.
5. Return the existing `AuthResult` and token/session shape, including real role and MFA challenge where needed. Public social sign-up must create a learner, not grant instructor/admin privileges. Return a useful documented problem response for rejection.
6. Add an explicit capability/configuration contract so the frontend enables GIS only once the client ID, deployed credential route and origin configuration are ready. Keep existing PKCE sign-in available during migration and if Google scripts are blocked.
7. Frontend follow-up: render Google's actual `google.accounts.id.renderButton` with standard/large/outline/continue_with settings in the full-width slot. Google controls whether a personalized button appears; do not recreate account identity or promise a name/photo for every visitor. Do not load a nonfunctional GIS button against the code-only exchange.
8. Test a new visitor, an eligible returning Google visitor, another account, cancellation, blocked Google script, invalid/expired/replayed token, wrong audience and suspended/MFA accounts. Confirm role-based redirects to the learner/instructor/admin web workspace.

References: [Google button integration](https://developers.google.com/identity/gsi/web/guides/display-button), [personalized-button conditions](https://developers.google.com/identity/gsi/web/guides/personalized-button), [server-side verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

## 1. What needs to happen next

1. **Validate real authorized journeys.** All 41 baseline and 67 expanded anonymous route/status checks now pass. Test real learner/instructor/manager/admin permissions, ownership and record mutations instead of treating 401 responses as end-to-end success.
2. **Populate approved content.** Categories, courses and help articles still have zero records. Publish actual courses/media and approved help articles through real workflows; do not fill the site with fixtures.
3. **Replace placeholder legal documents.** The live terms/privacy HTML still explicitly says it is for testing and will be replaced. The frontend deliberately blocks that placeholder copy.
4. **Align notifications with the documented Beams design.** `GET /me/beams-token` is now in the contract. Existing frontend packages are Channels clients. Supply the public Beams instance/configuration, integrate the correct device/browser clients, and test token scope, logout, preferences and actual delivery. A separate Channels authorizer is optional only if Channels is also wanted.
5. **Validate Zoom and signed media/file workflows.** Zoom is now connected/default according to `/config`. Test host allocation/conflicts, booking/attendance, one-time external/embedded joins, signed resources/certificates/exports, expiry, replay and cross-user access. Configuration signals and unsigned-link rejection are not successful provider delivery tests.
6. **Close remaining product/contract decisions.** Instructor public onboarding is still unspecified; the contract still creates learners via public signup. Instructor tag discovery, prerequisite/general drip rules, audio lessons, badge earning and SCORM/xAPI remain gaps or explicitly deferred scope. Requirements coverage is in Appendix A.
7. **Finish outstanding frontend controls and assurance work.** See section 7 and the appendices. Correct APIs do not create missing web editors or establish accessibility, privacy, performance and operational compliance by themselves.

Do not change documented field names, units, authorization, idempotency or resource scopes without a coordinated contract change. Test identities must be provided through a secure channel, not committed to this file.

## 2. Current observed responses — anonymous checks, not full readiness

Checked at `2026-12-06T15:22:18.174Z` UTC. The matched audit checked **41 routes with 0 HTTP/status mismatches**, down from 30 mismatches on December 5. Two legal-content warnings remain. Separate expanded coverage: **67 routes, 0 mismatches**; response schema validation: **70 responses, 0 issues**. Protected operations were not exercised with valid bearer identities.

| Route checked with GET | Expected anonymous response | Observed | Remaining acceptance |
| --- | --- | --- | --- |
| `/v1/admin/attention` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/audit-logs` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/categories` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/certificates` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/cohorts` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/courses` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/dashboard` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/integrations` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/invitations` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/payments` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/refunds` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/support/tickets` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/admin/users` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/categories` | 200 | **200**; 0 records | Publish actual content; the collection is empty, not unavailable. |
| `/v1/config` | 200 | **200** | Preserve response contract and test the actual workflow. |
| `/v1/courses` | 200 | **200**; 0 records | Publish actual content; the collection is empty, not unavailable. |
| `/v1/courses/suggestions` | 200 | **200**; 0 records | Publish actual content; the collection is empty, not unavailable. |
| `/v1/health/ready` | 200 | **200** | Preserve response contract and test the actual workflow. |
| `/v1/help/articles` | 200 | **200**; 0 records | Publish actual content; the collection is empty, not unavailable. |
| `/v1/help/categories` | 200 | **200**; 6 records | Preserve response contract and test the actual workflow. |
| `/v1/instructor/announcements` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/instructor/courses` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/instructor/dashboard` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/instructor/discussions` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/instructor/live-sessions` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/instructor/students` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/instructor/submissions` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/legal/privacy` | 200 | **200** | The backend legal document is still placeholder/test content. |
| `/v1/legal/terms` | 200 | **200** | The backend legal document is still placeholder/test content. |
| `/v1/me` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/cart` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/certificates` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/enrollments` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/home` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/instructor-profile` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/notification-preferences` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/orders` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/me/wishlist` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/notifications` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/support/tickets` | 401 | **401** | Test authorized/scoped behavior with a real role account. |
| `/v1/support/topics` | 200 | **200**; 7 records | Preserve response contract and test the actual workflow. |

## 3. Web routes and API ownership

| Web area | Routes | Backend dependencies |
| --- | --- | --- |
| Public discovery | `/`, `/courses`, `/courses/{uuid}` | categories, catalogue, suggestions, course detail/curriculum/reviews/similar; real currency and published availability |
| Authentication | `/login`, `/signup`, `/auth/callback` | config/legal versions, sign-up, email delivery/verification/resend, password reset, login/MFA, Google PKCE, refresh/logout |
| Learner | `/dashboard`, `/dashboard/courses`, `/dashboard/courses/{enrollmentId}`, `/dashboard/account`, `/dashboard/notifications` | own home feed, enrollments and curriculum, actual profile/preferences and notifications |
| Learning | `/dashboard/lessons/{id}`, `/lessons/{id}`, `/dashboard/quizzes/{id}`, `/dashboard/assignments/{id}` | authorized lesson detail, public preview playback, HLS/media cookies, progress/completion, resources, quiz attempts/answers/results, assignment submissions |
| Commerce | `/dashboard/wishlist`, `/checkout`, `/dashboard/orders` | account wishlist/cart, server totals/promos, idempotent orders, provider payment actions, webhook-confirmed paid status |
| Credentials | `/verify`, `/verify/{code}`, `/dashboard/certificates` | live verification, own certificate records and signed PDF download; real certification requirements |
| Help/support | `/guides`, `/guides/{articleId}`, `/faq`, `/contact/form`, `/dashboard/support` | published help articles/categories, support topics, ticket lists/details/replies; public contact opens email honestly |
| Instructor | `/instructor`, `/instructor/courses`, `/instructor/courses/{id}`, `/instructor/students`, `/instructor/submissions`, `/instructor/live-sessions`, `/instructor/discussions`, `/instructor/announcements` | instructor-scoped dashboard and records; create/edit course basics, publish checklist, submit for review, grade work |
| Admin | `/admin`, `/admin/users`, `/admin/courses`, `/admin/categories`, `/admin/invitations`, `/admin/payments`, `/admin/refunds`, `/admin/certificates`, `/admin/support/tickets`, `/admin/integrations`, `/admin/audit-logs` | admin dashboard and managed records; real invites, categories and course review decisions |

**Role routing:** learner → `/dashboard`; instructor → `/instructor`; manager → `/manager`; admin → `/admin`. The API must return the correct role and permissions on login, refresh and `/me`. Frontend visibility is not authorization. An instructor must not read another instructor's private course/student data, and a learner must not call instructor/admin mutations.

## 4. Contract rules every implementation must honor

- JSON keys use camelCase; enum values follow the exact contract, usually lower_snake_case. UUID resource IDs are not slugs, course titles or enrollment IDs used interchangeably.
- Money is `{ "amountMinor": <integer>, "currency": "<ISO 4217>" }`. All cart totals, discounts, payment amounts and refunds are computed on the server. The website no longer uses hardcoded FX rates.
- Cursor lists use `{ "data": [...], "page": { "nextCursor": <string|null>, "hasMore": <boolean> } }`. Follow the documented cursor/limit filters. Return a real empty list for zero records; never a made-up record or a 404 for an empty collection.
- Failures use `application/problem+json` with `status`, stable `code`, user-safe title/detail, and `errors: [{field,message}]` where appropriate. Keep 401, 403, 404, 409, 412, 422, 429 and provider/worker failures distinct.
- Honor `Idempotency-Key` on every operation marked required in the inventory. Replay the original result for the same identity/key/body; reject the same key with a different body. Do not create duplicate orders, attempts, invitations, tickets, bookings or submissions after ambiguous retries.
- Honor `If-Match`/ETags where documented. Return 412 for stale writes. Preserve request IDs and rate-limit headers for debugging.
- Refresh tokens rotate. Old-token reuse revokes the session according to the contract. The web client coordinates refreshes and does not invent an authenticated session on failure.
- Sensitive operations marked `X-Step-Up-Token` require a real token from `POST /v1/auth/step-up` with its documented ten-minute expiry. Do not silently bypass MFA/step-up to make a button work.
- For authenticated lists, respect role, instructor permission and ownership/cohort scopes from `x-permissions`. Enforce all of this on the backend, not just in the dashboard navigation.
- An operation marked `x-reserved: true` may legitimately return the documented 501. Do not advertise it as operational in the web app until it is implemented. Reserved/out-of-v1 work is not a license to fabricate successful responses.

## 5. Exact implementation requirements by workflow

### Authentication and session

- `/config` must provide the actual current `termsVersion`, `privacyVersion`, feature flags, upload limits, support settings and certification rules.
- Sign-up must enforce validation, terms version, unique identity and email verification. Send a real message. Rate-limit resend/reset without exposing account existence.
- Login/email verification/Google exchange must return the documented `status` and `tokens` or MFA challenge. Tokens contain the real user role, landing and expiry; staff permissions must agree with `/me`.
- Google: implement `/auth/federated/start` and `/auth/federated/exchange` with PKCE and state verification. Allow the actual production `/auth/callback` URI and the intended local test origin (`http://localhost:3003/auth/callback`); provider registration must match. Do not pass provider secrets to the browser.
- Password reset and MFA must work with actual delivered codes/authenticator codes. No universal test code in production.

### Catalogue, enrollment and progress

- Publish approved courses only; respect course availability, preview flags and enrollment ownership. An enrollment UUID and a course UUID are different identifiers.
- The instructor creates/edits a draft, adds real curriculum/media/pricing, passes the publish checklist and submits it; the admin approves it. Only then should the public catalogue list it.
- `/me/home` returns the real greeting, current lesson/progress, recommendations/categories and unread count. No fake counters or fabricated streaks are needed.
- Lesson detail is protected; preview playback is the documented public route. HLS manifests/segments must remain accessible for the lifetime of their signed playback authorization. Send correct MIME types and range responses.
- The web playback bridge maps backend-origin media to `/yz/media` and applies short-lived media cookies on the same origin. Ensure manifests use resolvable relative/signed segment paths. External CDN hosts need compatible CORS and cookie authorization; do not depend on a cookie the frontend cannot set for another domain.
- Persist real position/played-time progress and completion. Reject locked lessons. Return recomputed enrollment progress and next lesson IDs. Unlock modules/quizzes only according to server rules.
- Quiz attempts use server deadlines, answers and grading. Keep correct answers private until the contract permits review. Support resumed attempts and manual grading where needed.
- Assignment submissions must accept the documented upload IDs and/or written/project-link note, enforce limits/deadlines, retain attempts and return grades/feedback. File-based submission/editor UI is a remaining frontend task, not something to fake in the API.

### Payments and orders

- Wishlist/cart belong to the signed-in user; list/add/remove operations must persist.
- Quote, cart, promo and order calculations are server authoritative. Do not return a fake discount for an invalid promo code.
- Create orders idempotently; return the actual `Payment.next` action: real HTTPS hosted authorization URL and/or actual expiring bank-transfer instructions. Never collect raw card details in a custom web form.
- Verify payment webhooks cryptographically; process duplicate events idempotently; update payment/order status and grant enrollment exactly once in the same durable workflow. The browser return URL alone must not mark an order paid.
- Implement pending expiry, cancellation, failure/retry, receipt and refund rules. Refunds must reconcile with the provider, not just change UI state.

### Certificates and live certification

- Use actual certification rules from `/config` and enrollment certification progress. The contract requires lessons, revision/live-class attendance, required assessment passes and instructor sign-off; do not issue a certificate merely because the frontend shows 100% lessons.
- The contract currently declares class-size 10–20, five required assessments, sign-off and attendance rules. Treat the live config as authoritative; do not hardcode these assumptions in the browser.
- Generate a real credential record/code and PDF with actual learner/course/signatory information. Track PDF processing and retry failures. Verification must distinguish valid, revoked and not found. Owner download must return a real short-lived URL.
- Support the instructor certificate-template style/logo/signature upload and preview routes if template editing is enabled. The issued file link now uses signed `/certificate-files/{fileId}`; treat it as a time-limited capability and never replace it with an unsigned guessed path. The former `DEMO` credential must never become a production verification bypass.

### Help, support, notifications and legal

- Publish real help categories and articles with IDs, category, reading time, lead and documented content blocks. Empty published libraries return a list, not a fake search result.
- Support topics come from `/support/topics` and the documented config topic keys. Implement tickets and replies with the correct request fields: new ticket `{topic,subject,message,...}`; reply `{body,attachmentUploadIds?}`.
- Store notifications and unread/read-all state, respecting notification preferences. Mandatory transactional channels must remain enabled according to the contract.
- Publish approved final legal HTML, accurate versions and effective dates. Current test wording is blocked by the frontend. Support/contact addresses and SLAs must reflect an operating service.

### Instructor and admin

- Instructor dashboard uses the documented active learner/completion metrics, grading queue and engagement series. The platform must compute those from real activity; an empty range can legitimately have zero results.
- Instructor lists/details must be scoped to owned courses unless the permission explicitly allows more. Course-edit, curriculum, media, pricing, grading, publish and live-class transitions must enforce prerequisites and permissions.
- Admin overview returns actual user/course/ticket counts, signup series and attention items. Lists must agree with those counts and support documented filters/pagination.
- Admin course approval/request-changes, invitations, category management and user access changes must persist and appear in the audit trail. Reject self-demotion/last-admin operations as documented.
- Configure providers through the admin integration routes with write-only secrets, real test-and-enable results and sanitized errors. Never echo secrets in GET responses, audit details or screenshots.
- Support moderation, refunds, certificate revocation/resend, privacy requests, exports, cohorts and settings need their documented authorization, background jobs and status transitions before their web controls are enabled.

## 6. Concrete request shapes for core web actions

### `POST /v1/instructor/courses` — `InstructorCourseCreateRequest`

Authorization: `instructor+create_courses`. Idempotency: **optional**. Success: `201 InstructorCourse`.

```json
{
  "type": "object",
  "properties": {
    "title": {
      "type": "string",
      "minLength": 3,
      "maxLength": 120
    }
  },
  "additionalProperties": false
}
```

### `PATCH /v1/instructor/courses/{courseId}` — `InstructorCoursePatchRequest`

Authorization: `instructor+create_courses@own_courses`. Idempotency: **none**. Success: `200 InstructorCourse`.

```json
{
  "type": "object",
  "properties": {
    "title": {
      "type": "string",
      "minLength": 3,
      "maxLength": 120
    },
    "subtitle": {
      "type": [
        "string",
        "null"
      ],
      "minLength": 0,
      "maxLength": 160
    },
    "summary": {
      "type": [
        "string",
        "null"
      ],
      "minLength": 0,
      "maxLength": 300
    },
    "about": {
      "type": [
        "string",
        "null"
      ],
      "minLength": 0,
      "maxLength": 5000
    },
    "level": {
      "$ref": "#/components/schemas/CourseLevel"
    },
    "categoryId": {
      "type": "string",
      "format": "uuid"
    },
    "tagIds": {
      "type": "array",
      "items": {
        "type": "string",
        "format": "uuid"
      },
      "minItems": 0,
      "maxItems": 10
    },
    "learnPoints": {
      "type": "array",
      "items": {
        "type": "string",
        "minLength": 3,
        "maxLength": 120
      },
      "minItems": 0,
      "maxItems": 8
    },
    "language": {
      "type": "string",
      "pattern": "^[a-z]{2}(-[A-Z]{2})?$",
      "description": "BCP 47 language tag, e.g. en-NG"
    }
  },
  "additionalProperties": false
}
```

### `PUT /v1/instructor/courses/{courseId}/pricing` — `InstructorPricingPutRequest`

Authorization: `instructor+create_courses@own_courses`. Idempotency: **none**. Success: `200 Pricing`.

```json
{
  "type": "object",
  "required": [
    "price"
  ],
  "properties": {
    "price": {
      "$ref": "#/components/schemas/Money"
    },
    "listPrice": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/Money"
        },
        {
          "type": "null"
        }
      ],
      "description": "strike-through (D-A8)"
    },
    "discount": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/PricingDiscountInput"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/instructor/courses/{courseId}/modules` — `InstructorModuleCreateRequest`

Authorization: `instructor+create_courses@own_courses`. Idempotency: **none**. Success: `201 ModuleAuthoring`.

```json
{
  "type": "object",
  "required": [
    "title"
  ],
  "properties": {
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 120
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/instructor/modules/{moduleId}/lessons` — `InstructorLessonCreateRequest`

Authorization: `instructor+create_courses@own_courses`. Idempotency: **none**. Success: `201 LessonAuthoring`.

```json
{
  "type": "object",
  "required": [
    "type"
  ],
  "properties": {
    "type": {
      "$ref": "#/components/schemas/LessonType"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 160
    },
    "isPreview": {
      "type": "boolean",
      "default": false
    }
  },
  "additionalProperties": false
}
```

### `PUT /v1/instructor/submissions/{submissionId}/grade` — `GradeInput`

Authorization: `instructor+grade_submissions@own_courses`. Idempotency: **none**. Success: `200 SubmissionDetail`.

```json
{
  "type": "object",
  "required": [
    "score"
  ],
  "properties": {
    "score": {
      "type": "number",
      "minimum": 0,
      "description": "0..maxScore"
    },
    "feedback": {
      "type": "string",
      "minLength": 0,
      "maxLength": 5000
    },
    "rubricScores": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/RubricScore"
      },
      "minItems": 0,
      "maxItems": 20
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/admin/invitations` — `AdminInvitationCreateRequest`

Authorization: `admin`. Idempotency: **optional**. Success: `201 Invitation`.

```json
{
  "type": "object",
  "required": [
    "email",
    "role"
  ],
  "properties": {
    "email": {
      "type": "string",
      "format": "email",
      "maxLength": 254
    },
    "role": {
      "$ref": "#/components/schemas/UserRole",
      "default": "learner"
    },
    "message": {
      "type": "string",
      "minLength": 0,
      "maxLength": 500
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/admin/categories` — `AdminCategoryCreateRequest`

Authorization: `admin`. Idempotency: **none**. Success: `201 Category`.

```json
{
  "type": "object",
  "required": [
    "name"
  ],
  "properties": {
    "name": {
      "type": "string",
      "minLength": 2,
      "maxLength": 60
    },
    "slug": {
      "type": "string",
      "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$",
      "minLength": 2,
      "maxLength": 80
    },
    "iconKey": {
      "type": "string",
      "minLength": 1,
      "maxLength": 40
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/admin/courses/{courseId}/request-changes` — `AdminCourseRequestChangesRequest`

Authorization: `admin`. Idempotency: **none**. Success: `200 AdminCourseRow`.

```json
{
  "type": "object",
  "required": [
    "comment"
  ],
  "properties": {
    "comment": {
      "type": "string",
      "minLength": 1,
      "maxLength": 2000
    }
  },
  "additionalProperties": false
}
```

### `PATCH /v1/me` — `MePatchRequest`

Authorization: `auth`. Idempotency: **none**. Success: `200 Me`.

```json
{
  "type": "object",
  "properties": {
    "fullName": {
      "type": "string",
      "minLength": 2,
      "maxLength": 120
    },
    "phone": {
      "type": [
        "string",
        "null"
      ],
      "pattern": "^\\+[1-9][0-9]{7,14}$"
    },
    "timezone": {
      "type": "string",
      "maxLength": 64,
      "description": "IANA time zone, e.g. Africa/Lagos"
    },
    "locale": {
      "type": "string",
      "pattern": "^[a-z]{2}(-[A-Z]{2})?$",
      "description": "BCP 47 language tag, e.g. en-NG"
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/me/orders` — `OrderCreateRequest`

Authorization: `auth`. Idempotency: **required**. Success: `201 Order`.

```json
{
  "type": "object",
  "required": [
    "paymentMethod"
  ],
  "properties": {
    "paymentMethod": {
      "$ref": "#/components/schemas/PaymentMethodType"
    },
    "savedPaymentMethodId": {
      "type": "string",
      "format": "uuid",
      "description": "charge a saved card"
    },
    "saveCard": {
      "type": "boolean",
      "description": "Save card for next time",
      "default": false
    },
    "returnUrl": {
      "type": "string",
      "format": "uri",
      "maxLength": 2048,
      "description": "deep link for hosted PSP pages"
    },
    "promoCode": {
      "type": "string",
      "pattern": "^[A-Z0-9]{3,24}$"
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/support/tickets` — `TicketCreateRequest`

Authorization: `auth`. Idempotency: **required**. Success: `201 Ticket`.

```json
{
  "type": "object",
  "required": [
    "topic",
    "subject",
    "message"
  ],
  "properties": {
    "topic": {
      "$ref": "#/components/schemas/TicketTopic"
    },
    "subject": {
      "type": "string",
      "minLength": 3,
      "maxLength": 120
    },
    "message": {
      "type": "string",
      "minLength": 1,
      "maxLength": 5000
    },
    "attachmentUploadIds": {
      "type": "array",
      "items": {
        "type": "string",
        "format": "uuid"
      },
      "minItems": 0,
      "maxItems": 5,
      "description": "screenshot (Optional)"
    },
    "context": {
      "$ref": "#/components/schemas/TicketContext"
    }
  },
  "additionalProperties": false
}
```

### `POST /v1/support/tickets/{ticketId}/messages` — `TicketReplyRequest`

Authorization: `auth@requester`. Idempotency: **optional**. Success: `201 TicketMessage`.

```json
{
  "type": "object",
  "required": [
    "body"
  ],
  "properties": {
    "body": {
      "type": "string",
      "minLength": 1,
      "maxLength": 5000
    },
    "attachmentUploadIds": {
      "type": "array",
      "items": {
        "type": "string",
        "format": "uuid"
      },
      "minItems": 0,
      "maxItems": 5
    }
  },
  "additionalProperties": false
}
```

## 6A. New December 6 contracts to wire and test

### Pusher Beams user token

`GET /v1/me/beams-token`, bearer auth, optional `user_id` query UUID that must equal the current user. Success is `{"token":"<Beams JWT>"}`. Token validity is documented as 12 hours; 503 `service_unavailable` is described when the service is not configured. No real token was requested or logged during this anonymous audit. The OpenAPI lists the 503 in description/x-errors but relies on `default` rather than an explicit 503 response entry; make SDK/error documentation consistent.

### Signed file delivery

- `GET /v1/files/{uploadId}/{fileName}` — requires issued `exp`/`sig`, resolves one authorized uploaded file.
- `GET /v1/certificate-files/{fileId}` — issued `exp`/`sig`, certificate or preview PDF, documented 15-minute link.
- `GET /v1/export-files/{exportId}` — issued `exp`/`sig` or `share`; normal link 15 minutes, share link 24 hours, export object lifetime seven days.

All three rejected unsigned requests with 403. Test valid links from their authorized issuer flows; do not construct signatures in the frontend, weaken authorization, expose private records in a public sitemap, or treat unsigned 403 as proof that PDF/export/media generation works.

### One-time live joins and browser embedding

- `GET /v1/live-join/{sessionId}` — signed `u`, `r`, `exp`, `sig`; 302 to provider for a valid one-time request. Missing signatures were rejected with 403.
- `GET /v1/live-join/{sessionId}/embed` — separate one-time link returned as optional `JoinInfo.embedUrl`, yielding `EmbedInfo` for browser Meeting SDK use. Missing signatures were rejected with 403.
- `JoinInfo` keeps `joinUrl`, `expiresAt`, `provider`, `role`; `embedUrl` is optional. Keep the external join fallback when embedding is not available.
- `EmbedInfo` contains `sdkKey`, `signature`, `meetingNumber`, `passcode`, `role`, `userName`, `userEmail`, nullable `registrantToken` and nullable `zak`. These are runtime credentials: do not cache, log, persist or include them in analytics, share metadata or error reports. Map fields to the Meeting SDK deliberately, including the API's `passcode` to the SDK's password argument.
- `ZoomConfigInput` adds `hostUser`, `webhookSecretToken`, `sdkClientId`, `sdkClientSecret`. The SDK pair is optional for embedding; host/event-subscription configuration must satisfy the connection checks. Secrets remain backend-only/write-only.
- Schedule/reschedule can return 409 `no_live_host_available`. Acknowledge the conflict; let the user change time or authorized host capacity. Do not silently fake a booked session.
- **Documentation ambiguity to clarify:** `/instructor/live-sessions/{id}/join-link` still promises an app/deep link that requires a signed-in, booked user; the new `/live-join` description also refers to the instructor share link pointing at the signed redirect. Confirm the intended behavior and ensure sharing cannot grant a moderator's credential. Its response field is `shareUrl`; the native instructor client was corrected to read that field instead of `url`/`joinUrl`.

## 7. Frontend status — do not assign these to the backend developer

### Implemented in this checkout

- A responsive sidebar/header workspace UI for learner, instructor, institutional manager and admin, with active routes, profile identity, role checks and consistent loading, empty and error states.
- Staff authentication redirects to the corresponding **web** dashboard, not a message directing people to mobile apps.
- Learner API-backed profile, notifications, enrollments, lessons, quizzes, written assignments, wishlist, cart/orders, certificates and support flows.
- Instructor API-backed overview, course studio, teaching profile, learners, grading queue, live-session list, discussions and announcements; real invitation onboarding and assignment grading controls. See instructor-flow.md for exact implemented versus remaining controls.
- Admin API-backed overview, people/course/category/invitation/payment/refund/certificate/support/integration/audit views; invitations/category creation and course approval/request-changes controls.
- No production mock catalogue, identities, progress, grades, notifications, payment confirmations or verified certificates.

### Still requires frontend implementation or expansion

These are **not backend-only blockers**. Return correct APIs first, then complete/test the corresponding web controls:

- Invitation acceptance (`/join/{token}`) and manager/admin cohort UI are implemented against the documented APIs, but authenticated acceptance, scoped import/assignment and production role enforcement remain unverified. Open instructor self-registration/application is not in the contract and remains a product decision.
- Instructor studio now includes course metadata/category/outcomes, module/lesson creation, module move-up, lesson flags/notes, signed single/multipart media upload, processing check, file attachment, thumbnail, pricing/promo, quiz question/settings and assignment builders, actionable publishing checklist and teaching profile. Remaining: complete reorder/move/delete/rename UX, tag lookup/picker, rich text/audio contract, full rubric/template/signature editor, cross-visit upload resume and public instructor role onboarding.
- Browser file attachments for assignments and support, upload resume/progress, discussion reply views, announcement creation, live-session creation/booking/attendance/recording controls, and skill-check/sign-off workflows.
- Full admin user role/suspension/session controls; secure step-up/MFA UI; refund approval/provider reconciliation; integration secret/test-enable forms; ticket moderation/replies; certificate revocation/resend; privacy requests, advanced cohort management, settings, reports/exports and failure/retry controls.
- Review/payment-provider retry/refund/receipt management, profile security/password/MFA/session management, and remaining account settings beyond the current profile/notification forms.
- Pagination/search validation against real multi-page datasets, accessible keyboard behavior, attachment formats and external HLS CDN configuration.
- Authenticated end-to-end tests for all four web roles. Only read-only, anonymous backend checks and signed-out UI/build checks have been completed without supplied role accounts.

**A backend deployment cannot, on its own, make these absent web editors appear. Do not describe all features as launch-ready until both sides and the acceptance journeys below pass.**

## 8. Acceptance checklist — return evidence, not screenshots of fixtures

- [ ] Public pages use actual published data; zero results and API errors produce honest states.
- [ ] A real learner can sign up, receive email, verify, log in, refresh, sign out, reset password and complete configured MFA/Google sign-in.
- [ ] Learner attempts to read or mutate instructor/admin resources receive 403; anonymous requests receive 401; an instructor cannot access someone else's private course/student data.
- [ ] An instructor creates a draft, adds real lessons/media/resources/assessment/pricing, resolves checklist issues and submits it for review.
- [ ] An admin sees the review, requests changes with a comment, the instructor revises, the admin approves, and the public catalogue shows the approved course.
- [ ] The learner's cart and wishlist persist across devices/sessions. Invalid promos fail. All displayed charge totals match provider/server amounts in the returned currency.
- [ ] A provider test-mode payment creates exactly one paid order and enrollment after a verified webhook; duplicate webhooks/retries do not duplicate either. A failed/cancelled payment does not enroll the learner. Use an agreed real provider test environment, never fake frontend success.
- [ ] The enrolled learner can play authorized HLS, resume after reload, save progress, use actual resources, complete/unlock lessons and receive real quiz/assignment grades.
- [ ] Certification prerequisites are enforced. The instructor's real sign-off produces a real certificate/PDF; another user can verify the public code; revocation changes verification and download access.
- [ ] Notifications/read state/preferences and support tickets/replies persist and remain correctly scoped.
- [ ] Staff metrics, lists, audit records and search/pagination agree with database state. Sensitive actions require valid step-up tokens when specified.
- [ ] Email, queue/video/PDF jobs, object storage and provider webhooks can fail/retry visibly without pretending success.
- [ ] Final legal content is published. No test credentials, universal codes, fake counters or example transaction IDs are shipped to production.
- [ ] Build/lint, anonymous/role API tests and all implemented web journeys pass on the actual deployment origin.

For each completed item return: environment/build revision, operation and expected status, sanitized response shape or request ID, role used, and reproducible steps. Share secrets separately, not in issue comments or this file.

## 9. Safe reproduction commands

These commands are read-only. Set `API_URL` to the intended deployment. Tokens must be obtained through real authentication and supplied only in your local environment.

```sh
API_URL=https://16-170-53-222.sslip.io
curl -i "$API_URL/v1/config"
curl -i "$API_URL/v1/categories?limit=100"
curl -i "$API_URL/v1/courses?limit=100&sort=popular"
curl -i "$API_URL/v1/help/articles?limit=20"
curl -i "$API_URL/v1/me/home" # Expected 401 without a token, not a collection-route 404.
curl -i -H "Authorization: Bearer $LEARNER_TOKEN" "$API_URL/v1/me/home"
curl -i -H "Authorization: Bearer $INSTRUCTOR_TOKEN" "$API_URL/v1/instructor/dashboard?range=30d"
curl -i -H "Authorization: Bearer $ADMIN_TOKEN" "$API_URL/v1/admin/dashboard"
```

## 10. Complete current-contract endpoint inventory

Generated from the December 6 live OpenAPI: **367 operations across 300 paths**, still labelled version `1.0.0`. Six operations were added since December 5; none were removed. The snapshot is in `web/docs/openapi.snapshot.json`, the structural diff in `web/docs/api-contract-diff.json`, and named schemas in the live documentation. This inventory is **not a claim that every documented workflow has been functionally tested**. HTTP status checks and authorized transaction evidence are separate.

### Shared / learner / public — 172 operations

| Method / path | Permissions | JSON request | Success response | Idempotency / step-up | Evidence status |
| --- | --- | --- | --- | --- | --- |
| `GET /v1/config` | public | No JSON body | 200 AppConfig | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/legal/{document}` | public | No JSON body | 200 LegalDocument | none | Documented; functional validation pending |
| `GET /v1/health/live` | public | No JSON body | 200 Health | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/health/ready` | public | No JSON body | 200 Health | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/auth/signup` | public | AuthSignupRequest | 201 AuthSignupResponse | optional | Documented; functional validation pending |
| `POST /v1/auth/verify-email` | public | AuthVerifyEmailRequest | 200 AuthResult | none | Documented; functional validation pending |
| `POST /v1/auth/verify-email/resend` | public | AuthVerifyEmailResendRequest | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/auth/login` | public | AuthLoginRequest | 200 AuthResult | none | Documented; functional validation pending |
| `POST /v1/auth/mfa/verify` | public | AuthMfaVerifyRequest | 200 AuthResult | none | Documented; functional validation pending |
| `POST /v1/auth/refresh` | public | AuthRefreshRequest | 200 AuthTokens | none | Documented; functional validation pending |
| `POST /v1/auth/logout` | auth | AuthLogoutRequest | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/auth/password/forgot` | public | AuthPasswordForgotRequest | 202 Ok | none | Documented; functional validation pending |
| `POST /v1/auth/password/reset` | public | AuthPasswordResetRequest | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/auth/sso/discover` | public | AuthSsoDiscoverRequest | 200 SsoDiscovery | none | Documented; functional validation pending |
| `POST /v1/auth/federated/start` | public | AuthFederatedStartRequest | 200 FederatedStart | none | Documented; functional validation pending |
| `POST /v1/auth/federated/exchange` | public | AuthFederatedExchangeRequest | 200 AuthResult | none | Documented; functional validation pending |
| `GET /v1/auth/invitations/{token}` | public | No JSON body | 200 InvitationPreview | none | Documented; functional validation pending |
| `POST /v1/auth/invitations/{token}/accept` | public | AuthInvitationAcceptRequest | 201 AuthResult | none | Documented; functional validation pending |
| `POST /v1/auth/step-up` | auth | AuthStepUpRequest | 200 StepUpResult | none | Documented; functional validation pending |
| `GET /v1/me` | auth | No JSON body | 200 Me | none | Anonymous response checked; authorized/runtime tests pending |
| `PATCH /v1/me` | auth | MePatchRequest | 200 Me | none | Documented; functional validation pending |
| `PUT /v1/me/avatar` | auth | MeAvatarSetRequest | 200 Me | none | Documented; functional validation pending |
| `DELETE /v1/me/avatar` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/me/interests` | auth | No JSON body | 200 InterestSet | none | Anonymous response checked; authorized/runtime tests pending |
| `PUT /v1/me/interests` | auth | MeInterestsPutRequest | 200 InterestSet | none | Documented; functional validation pending |
| `GET /v1/me/instructor-profile` | instructor | No JSON body | 200 InstructorProfile | none | Anonymous response checked; authorized/runtime tests pending |
| `PUT /v1/me/instructor-profile` | instructor | InstructorProfileInput | 200 InstructorProfile | none | Documented; functional validation pending |
| `GET /v1/me/security` | auth | No JSON body | 200 SecuritySummary | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/me/password` | auth | MePasswordChangeRequest | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/me/mfa/totp/setup` | auth | No JSON body | 200 TotpSetup | none | Documented; functional validation pending |
| `POST /v1/me/mfa/totp/verify` | auth | MeMfaTotpVerifyRequest | 200 SecuritySummary | none | Documented; functional validation pending |
| `POST /v1/me/mfa/disable` | auth | MeMfaDisableRequest | 200 SecuritySummary | none; step-up | Documented; functional validation pending |
| `GET /v1/me/sessions` | auth | No JSON body | 200 SessionPage | none | Anonymous response checked; authorized/runtime tests pending |
| `DELETE /v1/me/sessions/{sessionId}` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/me/sessions/revoke-others` | auth | No JSON body | 200 MeSessionsRevokeOthersResponse | none | Documented; functional validation pending |
| `POST /v1/me/devices` | auth | MeDevicesRegisterRequest | 201 PushDevice | optional | Documented; functional validation pending |
| `DELETE /v1/me/devices/{deviceId}` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/me/notification-preferences` | auth | No JSON body | 200 NotificationPreferences | none | Anonymous response checked; authorized/runtime tests pending |
| `PUT /v1/me/notification-preferences` | auth | MeNotificationPreferencesPutRequest | 200 NotificationPreferences | none | Documented; functional validation pending |
| `GET /v1/me/identities` | auth | No JSON body | 200 IdentityPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/me/identities/{provider}/link` | auth | MeIdentityLinkStartRequest | 200 FederatedStart | none | Documented; functional validation pending |
| `POST /v1/me/identities/{provider}/link/complete` | auth | MeIdentityLinkCompleteRequest | 200 Identity | none | Documented; functional validation pending |
| `DELETE /v1/me/identities/{provider}` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/me/privacy-requests` | auth | No JSON body | 200 PrivacyRequestPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/me/privacy-requests` | auth | MePrivacyRequestCreateRequest | 201 PrivacyRequest | optional | Documented; functional validation pending |
| `GET /v1/me/privacy-requests/{requestId}` | auth | No JSON body | 200 PrivacyRequest | none | Documented; functional validation pending |
| `GET /v1/me/payment-methods` | auth | No JSON body | 200 SavedCardPage | none | Anonymous response checked; authorized/runtime tests pending |
| `DELETE /v1/me/payment-methods/{paymentMethodId}` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/uploads` | auth | UploadsCreateRequest | 201 Upload | optional | Documented; functional validation pending |
| `GET /v1/uploads/{uploadId}` | auth | No JSON body | 200 Upload | none | Documented; functional validation pending |
| `DELETE /v1/uploads/{uploadId}` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/uploads/{uploadId}/parts` | auth | UploadsPartUrlsRequest | 200 PartUrls | none | Documented; functional validation pending |
| `GET /v1/uploads/{uploadId}/parts` | auth | No JSON body | 200 UploadedParts | none | Documented; functional validation pending |
| `POST /v1/uploads/{uploadId}/complete` | auth | UploadsCompleteRequest | 202 Upload | none | Documented; functional validation pending |
| `PUT /v1/uploads/{uploadId}/parts/{partNumber}` | public | No JSON body | 200 UploadPart | none | Documented; functional validation pending |
| `GET /v1/media/{assetId}/{file}` | public | No JSON body | 200 string | none | Documented; functional validation pending |
| `GET /v1/files/{uploadId}/{fileName}` | public | No JSON body | 200 binary file | none | Documented; functional validation pending |
| `GET /v1/certificate-files/{fileId}` | public | No JSON body | 200 binary file | none | Documented; functional validation pending |
| `GET /v1/export-files/{exportId}` | public | No JSON body | 200 binary file | none | Documented; functional validation pending |
| `GET /v1/live-join/{sessionId}` | public | No JSON body | 302 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/live-join/{sessionId}/embed` | public | No JSON body | 200 EmbedInfo | none | Documented; functional validation pending |
| `GET /v1/me/beams-token` | auth | No JSON body | 200 inline object: token | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/categories` | public | No JSON body | 200 CategoryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/courses` | public | No JSON body | 200 CoursesListResponse | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/courses/facets` | public | No JSON body | 200 CourseFacets | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/courses/suggestions` | public | No JSON body | 200 SuggestionPage | none | Documented; functional validation pending |
| `GET /v1/courses/recommended` | auth | No JSON body | 200 CourseCardPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/courses/featured` | public | No JSON body | 200 CourseCardPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/courses/{courseId}` | public | No JSON body | 200 CourseDetail | none | Documented; functional validation pending |
| `GET /v1/courses/{courseId}/curriculum` | public | No JSON body | 200 CurriculumOutline | none | Documented; functional validation pending |
| `GET /v1/courses/{courseId}/reviews` | public | No JSON body | 200 CourseReviewsListResponse | none | Documented; functional validation pending |
| `PUT /v1/courses/{courseId}/reviews/me` | learner | CourseReviewPutRequest | 200 Review | none | Documented; functional validation pending |
| `DELETE /v1/courses/{courseId}/reviews/me` | learner | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/courses/{courseId}/similar` | public | No JSON body | 200 CourseCardPage | none | Documented; functional validation pending |
| `GET /v1/instructors/{instructorId}` | public | No JSON body | 200 InstructorPublicProfile | none | Documented; functional validation pending |
| `GET /v1/instructors/{instructorId}/courses` | public | No JSON body | 200 CourseCardPage | none | Documented; functional validation pending |
| `GET /v1/me/home` | learner | No JSON body | 200 HomeFeed | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/me/wishlist` | auth | No JSON body | 200 CourseCardPage | none | Anonymous response checked; authorized/runtime tests pending |
| `PUT /v1/me/wishlist/{courseId}` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `DELETE /v1/me/wishlist/{courseId}` | auth | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/me/wishlist/{courseId}/move-to-cart` | auth | No JSON body | 200 Cart | none | Documented; functional validation pending |
| `GET /v1/me/cart` | auth | No JSON body | 200 Cart | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/me/cart/items` | auth | CartItemAddRequest | 200 Cart | none | Documented; functional validation pending |
| `DELETE /v1/me/cart/items/{courseId}` | auth | No JSON body | 200 Cart | none | Documented; functional validation pending |
| `POST /v1/me/cart/items/{courseId}/save-for-later` | auth | No JSON body | 200 Cart | none | Documented; functional validation pending |
| `POST /v1/me/cart/saved/{courseId}/move-to-cart` | auth | No JSON body | 200 Cart | none | Documented; functional validation pending |
| `DELETE /v1/me/cart/saved/{courseId}` | auth | No JSON body | 200 Cart | none | Documented; functional validation pending |
| `POST /v1/me/cart/promo` | auth | CartPromoApplyRequest | 200 Cart | none | Documented; functional validation pending |
| `DELETE /v1/me/cart/promo` | auth | No JSON body | 200 Cart | none | Documented; functional validation pending |
| `POST /v1/me/cart/merge` | auth | CartMergeRequest | 200 Cart | none | Documented; functional validation pending |
| `POST /v1/cart/quote` | public | CartQuoteRequest | 200 CartQuote | none | Documented; functional validation pending |
| `POST /v1/me/orders` | auth | OrderCreateRequest | 201 Order | required | Documented; functional validation pending |
| `GET /v1/me/orders` | auth | No JSON body | 200 OrderSummaryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/me/orders/{orderId}` | auth | No JSON body | 200 Order | none | Documented; functional validation pending |
| `POST /v1/me/orders/{orderId}/payments` | auth | OrderPaymentCreateRequest | 201 Order | required | Documented; functional validation pending |
| `POST /v1/me/orders/{orderId}/cancel` | auth | No JSON body | 200 Order | none | Documented; functional validation pending |
| `GET /v1/me/orders/{orderId}/receipt` | auth | No JSON body | 200 Receipt | none | Documented; functional validation pending |
| `POST /v1/me/orders/{orderId}/receipt/resend` | auth | No JSON body | 202 Ok | none | Documented; functional validation pending |
| `GET /v1/me/orders/{orderId}/refund-eligibility` | auth | No JSON body | 200 RefundEligibility | none | Documented; functional validation pending |
| `POST /v1/me/orders/{orderId}/refund-requests` | auth | RefundRequestCreateRequest | 201 Refund | required | Documented; functional validation pending |
| `GET /v1/me/refunds` | auth | No JSON body | 200 RefundPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/me/enrollments` | learner | No JSON body | 200 EnrollmentPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/me/enrollments/{enrollmentId}` | learner | No JSON body | 200 Enrollment | none | Documented; functional validation pending |
| `GET /v1/me/enrollments/{enrollmentId}/certification` | learner | No JSON body | 200 CertificationProgress | none | Documented; functional validation pending |
| `GET /v1/lessons/{lessonId}` | learner@enrolled | No JSON body | 200 Lesson | none | Documented; functional validation pending |
| `GET /v1/lessons/{lessonId}/playback` | public | No JSON body | 200 Playback | none | Documented; functional validation pending |
| `PUT /v1/lessons/{lessonId}/progress` | learner@enrolled | LessonProgressPutRequest | 200 ProgressAck | none | Documented; functional validation pending |
| `POST /v1/lessons/{lessonId}/complete` | learner@enrolled | No JSON body | 200 CompleteResult | none | Documented; functional validation pending |
| `GET /v1/lessons/{lessonId}/resources` | learner@enrolled | No JSON body | 200 LessonResourcePage | none | Documented; functional validation pending |
| `POST /v1/lessons/{lessonId}/issues` | learner@enrolled | LessonIssueCreateRequest | 201 LessonIssueCreateResponse | optional | Documented; functional validation pending |
| `GET /v1/me/grades` | learner | No JSON body | 200 GradePage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/lessons/{lessonId}/discussion` | learner@enrolled, instructor@own_courses | No JSON body | 200 DiscussionThreadPage | none | Documented; functional validation pending |
| `POST /v1/lessons/{lessonId}/discussion` | learner@enrolled | DiscussionCreateRequest | 201 DiscussionThread | optional | Documented; functional validation pending |
| `GET /v1/discussions/{threadId}` | learner@enrolled, instructor@own_courses, admin | No JSON body | 200 DiscussionThreadDetail | none | Documented; functional validation pending |
| `POST /v1/discussions/{threadId}/replies` | learner@enrolled, instructor@own_courses | DiscussionReplyCreateRequest | 201 DiscussionReply | optional | Documented; functional validation pending |
| `DELETE /v1/discussions/{threadId}/replies/{replyId}` | learner@self, instructor@own_courses, admin | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/quizzes/{quizId}` | learner@enrolled | No JSON body | 200 QuizInfo | none | Documented; functional validation pending |
| `POST /v1/quizzes/{quizId}/attempts` | learner@enrolled | No JSON body | 200 QuizAttempt | required | Documented; functional validation pending |
| `GET /v1/quizzes/{quizId}/attempts` | learner@enrolled | No JSON body | 200 QuizAttemptSummaryPage | none | Documented; functional validation pending |
| `GET /v1/quiz-attempts/{attemptId}` | learner@enrolled | No JSON body | 200 QuizAttempt | none | Documented; functional validation pending |
| `PUT /v1/quiz-attempts/{attemptId}/answers/{questionId}` | learner@enrolled | QuizAnswerPutRequest | 200 QuizAnswerPutResponse | none | Documented; functional validation pending |
| `POST /v1/quiz-attempts/{attemptId}/sync` | learner@enrolled | QuizAttemptSyncRequest | 200 SyncResult | optional | Documented; functional validation pending |
| `POST /v1/quiz-attempts/{attemptId}/submit` | learner@enrolled | No JSON body | 200 QuizResult | optional | Documented; functional validation pending |
| `GET /v1/quiz-attempts/{attemptId}/review` | learner@enrolled | No JSON body | 200 QuizReview | none | Documented; functional validation pending |
| `GET /v1/assignments/{assignmentId}` | learner@enrolled | No JSON body | 200 Assignment | none | Documented; functional validation pending |
| `POST /v1/assignments/{assignmentId}/submissions` | learner@enrolled | AssignmentSubmitRequest | 201 SubmissionLearner | required | Documented; functional validation pending |
| `GET /v1/assignments/{assignmentId}/submissions` | learner@enrolled | No JSON body | 200 SubmissionLearnerPage | none | Documented; functional validation pending |
| `GET /v1/me/submissions/{submissionId}` | learner@self | No JSON body | 200 SubmissionLearner | none | Documented; functional validation pending |
| `GET /v1/me/enrollments/{enrollmentId}/assessments` | learner | No JSON body | 200 SkillCheckOverview | none | Documented; functional validation pending |
| `POST /v1/me/assessment-attempts/{attemptId}/start` | learner@self | No JSON body | 200 AssessmentAttemptStart | optional | Documented; functional validation pending |
| `POST /v1/me/assessment-attempts/{attemptId}/submit` | learner@self | AssessmentAttemptSubmitRequest | 200 AssessmentAttempt | optional | Documented; functional validation pending |
| `GET /v1/me/assessment-attempts/{attemptId}` | learner@self | No JSON body | 200 AssessmentAttempt | none | Documented; functional validation pending |
| `GET /v1/courses/{courseId}/live-sessions` | learner@enrolled | No JSON body | 200 LiveSessionPage | none | Documented; functional validation pending |
| `GET /v1/live-sessions/{sessionId}` | auth | No JSON body | 200 LiveSession | none | Documented; functional validation pending |
| `POST /v1/live-sessions/{sessionId}/bookings` | learner@enrolled | LiveBookingCreateRequest | 201 Booking | required | Documented; functional validation pending |
| `POST /v1/live-sessions/{sessionId}/waitlist` | learner@enrolled | No JSON body | 201 Booking | required | Documented; functional validation pending |
| `GET /v1/me/bookings` | learner | No JSON body | 200 BookingPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/me/bookings/{bookingId}` | learner@self | No JSON body | 200 Booking | none | Documented; functional validation pending |
| `PATCH /v1/me/bookings/{bookingId}` | learner@self | BookingPatchRequest | 200 Booking | none | Documented; functional validation pending |
| `DELETE /v1/me/bookings/{bookingId}` | learner@self | No JSON body | 200 Booking | none | Documented; functional validation pending |
| `POST /v1/me/bookings/{bookingId}/join` | learner@self | No JSON body | 200 JoinInfo | none | Documented; functional validation pending |
| `GET /v1/me/bookings/{bookingId}/calendar.ics` | learner@self | No JSON body | 200 binary file | none | Documented; functional validation pending |
| `GET /v1/live-sessions/{sessionId}/recordings` | learner@enrolled, instructor@own_courses, admin | No JSON body | 200 RecordingPage | none | Documented; functional validation pending |
| `GET /v1/me/certificates` | learner | No JSON body | 200 CertificatePage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/me/certificates/{certificateId}` | learner@self | No JSON body | 200 Certificate | none | Documented; functional validation pending |
| `GET /v1/me/certificates/{certificateId}/download` | learner@self | No JSON body | 200 CertificateDownload | none | Documented; functional validation pending |
| `GET /v1/certificates/verify/{code}` | public | No JSON body | 200 CertificateVerification | none | Documented; functional validation pending |
| `GET /v1/conversations` | auth | No JSON body | 200 ConversationPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/conversations` | auth | ConversationCreateRequest | 201 Conversation | optional | Documented; functional validation pending |
| `GET /v1/conversations/{conversationId}` | auth@participant | No JSON body | 200 Conversation | none | Documented; functional validation pending |
| `GET /v1/conversations/{conversationId}/messages` | auth@participant | No JSON body | 200 MessagePage | none | Documented; functional validation pending |
| `POST /v1/conversations/{conversationId}/messages` | auth@participant | MessageSendRequest | 201 Message | optional | Documented; functional validation pending |
| `POST /v1/conversations/{conversationId}/read` | auth@participant | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/notifications` | auth | No JSON body | 200 NotificationPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/notifications/unread-count` | auth | No JSON body | 200 UnreadCount | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/notifications/{notificationId}/read` | auth@self | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/notifications/read-all` | auth | No JSON body | 200 NotificationReadAllResponse | none | Documented; functional validation pending |
| `GET /v1/help/categories` | public | No JSON body | 200 HelpCategoryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/help/articles` | public | No JSON body | 200 HelpArticleSummaryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/help/categories/{categoryId}/articles` | public | No JSON body | 200 HelpArticleSummaryPage | none | Documented; functional validation pending |
| `GET /v1/help/articles/{articleId}` | public | No JSON body | 200 HelpArticle | none | Documented; functional validation pending |
| `POST /v1/help/articles/{articleId}/feedback` | public | HelpArticleFeedbackRequest | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/feedback` | auth | FeedbackCreateRequest | 201 FeedbackCreateResponse | optional | Documented; functional validation pending |
| `GET /v1/support/topics` | public | No JSON body | 200 SupportTopicItemPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/support/tickets` | auth | No JSON body | 200 TicketSummaryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/support/tickets` | auth | TicketCreateRequest | 201 Ticket | required | Documented; functional validation pending |
| `GET /v1/support/tickets/{ticketId}` | auth@requester | No JSON body | 200 Ticket | none | Documented; functional validation pending |
| `PATCH /v1/support/tickets/{ticketId}` | auth@requester | TicketSetStatusRequest | 200 Ticket | none | Documented; functional validation pending |
| `POST /v1/support/tickets/{ticketId}/messages` | auth@requester | TicketReplyRequest | 201 TicketMessage | optional | Documented; functional validation pending |
| `GET /v1/exports/{exportId}` | auth@requester, admin | No JSON body | 200 Export | none | Documented; functional validation pending |
| `POST /v1/exports/{exportId}/share-link` | auth@requester, admin | No JSON body | 200 ShareLink | none | Documented; functional validation pending |
| `POST /v1/exports/{exportId}/retry` | auth@requester, admin | No JSON body | 202 JobRef | none | Documented; functional validation pending |

### Instructor — 70 operations

| Method / path | Permissions | JSON request | Success response | Idempotency / step-up | Evidence status |
| --- | --- | --- | --- | --- | --- |
| `GET /v1/instructor/dashboard` | instructor | No JSON body | 200 InstructorDashboard | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/instructor/courses` | instructor@own_courses | No JSON body | 200 InstructorCourseRowPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/instructor/courses` | instructor+create_courses | InstructorCourseCreateRequest | 201 InstructorCourse | optional | Documented; functional validation pending |
| `GET /v1/instructor/courses/{courseId}` | instructor@own_courses | No JSON body | 200 InstructorCourse | none | Documented; functional validation pending |
| `PATCH /v1/instructor/courses/{courseId}` | instructor+create_courses@own_courses | InstructorCoursePatchRequest | 200 InstructorCourse | none | Documented; functional validation pending |
| `DELETE /v1/instructor/courses/{courseId}` | instructor+create_courses@own_courses | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/instructor/courses/{courseId}/setup` | instructor@own_courses | No JSON body | 200 CourseSetup | none | Documented; functional validation pending |
| `GET /v1/instructor/courses/{courseId}/publish-checklist` | instructor@own_courses | No JSON body | 200 PublishChecklist | none | Documented; functional validation pending |
| `POST /v1/instructor/courses/{courseId}/publish` | instructor+create_courses@own_courses | No JSON body | 200 InstructorCourse | none | Documented; functional validation pending |
| `POST /v1/instructor/courses/{courseId}/unpublish` | instructor+create_courses@own_courses | InstructorCourseUnpublishRequest | 200 InstructorCourse | none | Documented; functional validation pending |
| `GET /v1/instructor/courses/{courseId}/pricing` | instructor@own_courses | No JSON body | 200 Pricing | none | Documented; functional validation pending |
| `PUT /v1/instructor/courses/{courseId}/pricing` | instructor+create_courses@own_courses | InstructorPricingPutRequest | 200 Pricing | none | Documented; functional validation pending |
| `PUT /v1/instructor/courses/{courseId}/thumbnail` | instructor+create_courses@own_courses | InstructorThumbnailPutRequest | 200 InstructorCourse | none | Documented; functional validation pending |
| `GET /v1/instructor/courses/{courseId}/curriculum` | instructor@own_courses | No JSON body | 200 CurriculumAuthoring | none | Documented; functional validation pending |
| `POST /v1/instructor/courses/{courseId}/modules` | instructor+create_courses@own_courses | InstructorModuleCreateRequest | 201 ModuleAuthoring | none | Documented; functional validation pending |
| `PATCH /v1/instructor/modules/{moduleId}` | instructor+create_courses@own_courses | InstructorModulePatchRequest | 200 ModuleAuthoring | none | Documented; functional validation pending |
| `DELETE /v1/instructor/modules/{moduleId}` | instructor+create_courses@own_courses | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `PUT /v1/instructor/courses/{courseId}/modules/order` | instructor+create_courses@own_courses | InstructorModulesReorderRequest | 200 CurriculumAuthoring | none | Documented; functional validation pending |
| `POST /v1/instructor/modules/{moduleId}/lessons` | instructor+create_courses@own_courses | InstructorLessonCreateRequest | 201 LessonAuthoring | none | Documented; functional validation pending |
| `POST /v1/instructor/modules/{moduleId}/lessons/from-uploads` | instructor+create_courses@own_courses | InstructorLessonsFromUploadsRequest | 201 LessonAuthoringPage | none | Documented; functional validation pending |
| `GET /v1/instructor/lessons/{lessonId}` | instructor@own_courses | No JSON body | 200 LessonAuthoring | none | Documented; functional validation pending |
| `PATCH /v1/instructor/lessons/{lessonId}` | instructor+create_courses@own_courses | InstructorLessonPatchRequest | 200 LessonAuthoring | none | Documented; functional validation pending |
| `DELETE /v1/instructor/lessons/{lessonId}` | instructor+create_courses@own_courses | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `PUT /v1/instructor/modules/{moduleId}/lessons/order` | instructor+create_courses@own_courses | InstructorLessonsReorderRequest | 200 ModuleAuthoring | none | Documented; functional validation pending |
| `POST /v1/instructor/lessons/{lessonId}/move` | instructor+create_courses@own_courses | InstructorLessonMoveRequest | 200 CurriculumAuthoring | none | Documented; functional validation pending |
| `PUT /v1/instructor/lessons/{lessonId}/video` | instructor+create_courses@own_courses | InstructorLessonVideoPutRequest | 200 LessonAuthoring | none | Documented; functional validation pending |
| `DELETE /v1/instructor/lessons/{lessonId}/video` | instructor+create_courses@own_courses | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `PUT /v1/instructor/lessons/{lessonId}/document` | instructor+create_courses@own_courses | InstructorLessonDocumentPutRequest | 200 LessonAuthoring | none | Documented; functional validation pending |
| `POST /v1/instructor/lessons/{lessonId}/resources` | instructor+create_courses@own_courses | InstructorResourceCreateRequest | 201 LessonResource | none | Documented; functional validation pending |
| `DELETE /v1/instructor/lessons/{lessonId}/resources/{resourceId}` | instructor+create_courses@own_courses | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/instructor/quizzes/{quizId}` | instructor@own_courses | No JSON body | 200 QuizBuilder | none | Documented; functional validation pending |
| `PUT /v1/instructor/quizzes/{quizId}` | instructor+create_courses@own_courses | QuizBuilderPutRequest | 200 QuizBuilder | none | Documented; functional validation pending |
| `POST /v1/instructor/quizzes/{quizId}/questions` | instructor+create_courses@own_courses | QuestionInput | 201 QuestionAuthoring | none | Documented; functional validation pending |
| `PUT /v1/instructor/quizzes/{quizId}/questions/{questionId}` | instructor+create_courses@own_courses | QuestionInput | 200 QuestionAuthoring | none | Documented; functional validation pending |
| `DELETE /v1/instructor/quizzes/{quizId}/questions/{questionId}` | instructor+create_courses@own_courses | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `PUT /v1/instructor/quizzes/{quizId}/questions/order` | instructor+create_courses@own_courses | QuizQuestionsReorderRequest | 200 QuizBuilder | none | Documented; functional validation pending |
| `GET /v1/instructor/assessments/{assessmentId}` | instructor@own_courses | No JSON body | 200 AssessmentBuilder | none | Documented; functional validation pending |
| `PUT /v1/instructor/assessments/{assessmentId}` | instructor+create_courses@own_courses | AssessmentBuilderPutRequest | 200 AssessmentBuilder | none | Documented; functional validation pending |
| `GET /v1/instructor/assessments/{assessmentId}/rubric` | instructor@own_courses | No JSON body | 200 Rubric | none | Documented; functional validation pending |
| `PUT /v1/instructor/assessments/{assessmentId}/rubric` | instructor+create_courses@own_courses | RubricPutRequest | 200 Rubric | none | Documented; functional validation pending |
| `GET /v1/instructor/courses/{courseId}/skill-check` | instructor@own_courses | No JSON body | 200 SkillCheckConfig | none | Documented; functional validation pending |
| `PUT /v1/instructor/courses/{courseId}/skill-check` | instructor+create_courses@own_courses | SkillCheckConfigPutRequest | 200 SkillCheckConfig | none | Documented; functional validation pending |
| `GET /v1/instructor/submissions` | instructor+grade_submissions@own_courses | No JSON body | 200 GradingQueueItemPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/instructor/submissions/{submissionId}` | instructor+grade_submissions@own_courses | No JSON body | 200 SubmissionDetail | none | Documented; functional validation pending |
| `PUT /v1/instructor/submissions/{submissionId}/grade` | instructor+grade_submissions@own_courses | GradeInput | 200 SubmissionDetail | none | Documented; functional validation pending |
| `GET /v1/instructor/quiz-attempts/{attemptId}` | instructor+grade_submissions@own_courses | No JSON body | 200 QuizGradingDetail | none | Documented; functional validation pending |
| `PUT /v1/instructor/quiz-attempts/{attemptId}/grade` | instructor+grade_submissions@own_courses | QuizGradingSaveRequest | 200 QuizResult | none | Documented; functional validation pending |
| `GET /v1/instructor/assessment-attempts/{attemptId}` | instructor+grade_submissions@own_courses | No JSON body | 200 InstructorAttemptDetail | none | Documented; functional validation pending |
| `PATCH /v1/instructor/assessment-attempts/{attemptId}` | instructor+create_courses@own_courses | SkillCheckAttemptScheduleRequest | 200 AssessmentAttempt | none | Documented; functional validation pending |
| `PUT /v1/instructor/assessment-attempts/{attemptId}/review` | instructor+grade_submissions@own_courses | SkillCheckAttemptReviewRequest | 200 AssessmentAttempt | none | Documented; functional validation pending |
| `POST /v1/instructor/enrollments/{enrollmentId}/signoff` | instructor+grade_submissions@own_courses | No JSON body | 200 CertificationProgress | none | Documented; functional validation pending |
| `GET /v1/instructor/students` | instructor@own_courses | No JSON body | 200 StudentRowPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/instructor/students/{learnerId}` | instructor@own_courses | No JSON body | 200 StudentDetail | none | Documented; functional validation pending |
| `GET /v1/instructor/discussions` | instructor@own_courses | No JSON body | 200 DiscussionThreadPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/instructor/announcements` | instructor+send_announcements@own_courses | No JSON body | 200 AnnouncementPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/instructor/announcements` | instructor+send_announcements@own_courses | InstructorAnnouncementCreateRequest | 201 Announcement | required | Documented; functional validation pending |
| `GET /v1/instructor/announcements/{announcementId}` | instructor+send_announcements@own_courses | No JSON body | 200 Announcement | none | Documented; functional validation pending |
| `GET /v1/instructor/live-sessions` | instructor@own_courses | No JSON body | 200 InstructorLiveListResponse | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/instructor/live-sessions` | instructor+create_courses@own_courses | InstructorLiveCreateRequest | 201 LiveSession | required | Documented; functional validation pending |
| `GET /v1/instructor/live-sessions/{sessionId}` | instructor@own_courses | No JSON body | 200 LiveSession | none | Documented; functional validation pending |
| `PATCH /v1/instructor/live-sessions/{sessionId}` | instructor+create_courses@own_courses | InstructorLivePatchRequest | 200 LiveSession | none | Documented; functional validation pending |
| `POST /v1/instructor/live-sessions/{sessionId}/cancel` | instructor+create_courses@own_courses | InstructorLiveCancelRequest | 200 LiveSession | none | Documented; functional validation pending |
| `POST /v1/instructor/live-sessions/{sessionId}/join` | instructor@own_courses | No JSON body | 200 JoinInfo | none | Documented; functional validation pending |
| `GET /v1/instructor/live-sessions/{sessionId}/join-link` | instructor@own_courses | No JSON body | 200 InstructorLiveShareLinkResponse | none | Documented; functional validation pending |
| `POST /v1/instructor/live-sessions/{sessionId}/end` | instructor@own_courses | No JSON body | 200 LiveSession | none | Documented; functional validation pending |
| `GET /v1/instructor/live-sessions/{sessionId}/attendees` | instructor@own_courses | No JSON body | 200 AttendeePage | none | Documented; functional validation pending |
| `GET /v1/instructor/courses/{courseId}/certificate-template` | instructor@own_courses | No JSON body | 200 CertificateTemplate | none | Documented; functional validation pending |
| `PUT /v1/instructor/courses/{courseId}/certificate-template` | instructor+create_courses@own_courses | CertTemplatePutRequest | 200 CertificateTemplate | none | Documented; functional validation pending |
| `POST /v1/instructor/courses/{courseId}/certificate-template/preview` | instructor+create_courses@own_courses | CertTemplatePreviewRequest | 200 CertificateDownload | none | Documented; functional validation pending |
| `POST /v1/instructor/exports` | instructor+export_reports@own_courses | InstructorExportCreateRequest | 202 JobRef | required | Documented; functional validation pending |

### Admin — 118 operations

| Method / path | Permissions | JSON request | Success response | Idempotency / step-up | Evidence status |
| --- | --- | --- | --- | --- | --- |
| `GET /v1/admin/dashboard` | admin | No JSON body | 200 AdminDashboard | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/attention` | admin | No JSON body | 200 AttentionItemPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/badges` | admin, manager@own_cohorts | No JSON body | 200 AdminBadges | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/users` | admin, instructor+view_all_users | No JSON body | 200 AdminUserRowPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/users/{userId}` | admin, instructor+view_all_users | No JSON body | 200 AdminUser | none | Documented; functional validation pending |
| `PATCH /v1/admin/users/{userId}` | admin | AdminUserPatchRequest | 200 AdminUser | none | Documented; functional validation pending |
| `POST /v1/admin/users/{userId}/suspend` | admin | AdminUserSuspendRequest | 200 AdminUser | none | Documented; functional validation pending |
| `POST /v1/admin/users/{userId}/unsuspend` | admin | No JSON body | 200 AdminUser | none | Documented; functional validation pending |
| `POST /v1/admin/users/{userId}/password-reset` | admin | No JSON body | 202 Ok | none | Documented; functional validation pending |
| `POST /v1/admin/users/{userId}/revoke-sessions` | admin | No JSON body | 200 AdminUserSessionsRevokeResponse | none | Documented; functional validation pending |
| `GET /v1/admin/users/{userId}/enrollments` | admin, instructor+view_all_users | No JSON body | 200 EnrollmentPage | none | Documented; functional validation pending |
| `POST /v1/admin/users/bulk` | admin | AdminUsersBulkRequest | 200 BulkResult | optional | Documented; functional validation pending |
| `GET /v1/admin/learner-picker` | admin, manager@own_cohorts | No JSON body | 200 PickerRowPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/enrollments` | admin | AdminEnrollmentCreateRequest | 201 Enrollment | optional | Documented; functional validation pending |
| `POST /v1/admin/enrollments/{enrollmentId}/revoke` | admin | AdminEnrollmentRevokeRequest | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/invitations` | admin | No JSON body | 200 InvitationPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/invitations` | admin | AdminInvitationCreateRequest | 201 Invitation | optional | Documented; functional validation pending |
| `POST /v1/admin/invitations/{invitationId}/resend` | admin | No JSON body | 200 Invitation | none | Documented; functional validation pending |
| `POST /v1/admin/invitations/{invitationId}/revoke` | admin | No JSON body | 200 Invitation | none | Documented; functional validation pending |
| `GET /v1/admin/roles` | admin | No JSON body | 200 RolePermissionsPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/roles/{role}` | admin | No JSON body | 200 RolePermissions | none | Documented; functional validation pending |
| `PUT /v1/admin/roles/{role}/permissions` | admin | AdminRolePermissionsPutRequest | 200 RolePermissions | none; step-up | Documented; functional validation pending |
| `GET /v1/admin/courses` | admin | No JSON body | 200 AdminCourseRowPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/courses/{courseId}` | admin | No JSON body | 200 AdminCourseDetail | none | Documented; functional validation pending |
| `DELETE /v1/admin/courses/{courseId}` | admin | No JSON body | 204 empty/redirect | none; step-up | Documented; functional validation pending |
| `POST /v1/admin/courses/{courseId}/approve` | admin | No JSON body | 200 AdminCourseRow | none | Documented; functional validation pending |
| `POST /v1/admin/courses/{courseId}/request-changes` | admin | AdminCourseRequestChangesRequest | 200 AdminCourseRow | none | Documented; functional validation pending |
| `PUT /v1/admin/courses/{courseId}/featured` | admin | AdminCourseFeatureRequest | 200 AdminCourseRow | none | Documented; functional validation pending |
| `POST /v1/admin/courses/{courseId}/unpublish` | admin | AdminCourseUnpublishRequest | 200 AdminCourseRow | none | Documented; functional validation pending |
| `GET /v1/admin/categories` | admin | No JSON body | 200 CategoryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/categories` | admin | AdminCategoryCreateRequest | 201 Category | none | Documented; functional validation pending |
| `PATCH /v1/admin/categories/{categoryId}` | admin | AdminCategoryPatchRequest | 200 Category | none | Documented; functional validation pending |
| `DELETE /v1/admin/categories/{categoryId}` | admin | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/tags` | admin | No JSON body | 200 TagPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/tags` | admin | AdminTagCreateRequest | 201 Tag | none | Documented; functional validation pending |
| `PATCH /v1/admin/tags/{tagId}` | admin | AdminTagPatchRequest | 200 Tag | none | Documented; functional validation pending |
| `DELETE /v1/admin/tags/{tagId}` | admin | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/admin/imports` | admin, manager@own_cohorts | AdminImportCreateRequest | 201 CsvImport | optional | Documented; functional validation pending |
| `GET /v1/admin/imports/{importId}` | admin, manager@own_cohorts | No JSON body | 200 CsvImport | none | Documented; functional validation pending |
| `DELETE /v1/admin/imports/{importId}` | admin, manager@own_cohorts | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/imports/{importId}/errors.csv` | admin, manager@own_cohorts | No JSON body | 200 binary file | none | Documented; functional validation pending |
| `GET /v1/admin/imports/templates/{kind}.csv` | admin, manager@own_cohorts | No JSON body | 200 binary file | none | Documented; functional validation pending |
| `POST /v1/admin/imports/{importId}/commit` | admin, manager@own_cohorts | AdminImportCommitRequest | 202 JobRef | required | Documented; functional validation pending |
| `GET /v1/admin/payments` | admin, instructor+manage_payments@own_courses | No JSON body | 200 AdminPaymentPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/payments/{paymentId}` | admin, instructor+manage_payments@own_courses | No JSON body | 200 AdminPayment | none | Documented; functional validation pending |
| `GET /v1/admin/receipts` | admin | No JSON body | 200 ReceiptPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/receipts/{receiptId}` | admin | No JSON body | 200 Receipt | none | Documented; functional validation pending |
| `GET /v1/admin/refunds` | admin | No JSON body | 200 RefundPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/payments/{paymentId}/refunds` | admin | AdminRefundCreateRequest | 202 Refund | required; step-up | Documented; functional validation pending |
| `POST /v1/admin/refunds/{refundId}/approve` | admin | No JSON body | 202 Refund | required; step-up | Documented; functional validation pending |
| `POST /v1/admin/refunds/{refundId}/reject` | admin | AdminRefundRejectRequest | 200 Refund | none | Documented; functional validation pending |
| `GET /v1/admin/promo-codes` | admin, instructor+manage_payments@own_courses | No JSON body | 200 PromoCodePage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/promo-codes` | admin | AdminPromoCreateRequest | 201 PromoCode | none | Documented; functional validation pending |
| `GET /v1/admin/promo-codes/{promoId}` | admin, instructor+manage_payments@own_courses | No JSON body | 200 PromoCode | none | Documented; functional validation pending |
| `PATCH /v1/admin/promo-codes/{promoId}` | admin | AdminPromoPatchRequest | 200 PromoCode | none | Documented; functional validation pending |
| `DELETE /v1/admin/promo-codes/{promoId}` | admin | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/audit-logs` | admin | No JSON body | 200 AuditEntryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/audit-logs/{auditId}` | admin | No JSON body | 200 AuditEntry | none | Documented; functional validation pending |
| `GET /v1/admin/integrations` | admin | No JSON body | 200 IntegrationSummaryPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/integrations/{key}` | admin | No JSON body | 200 Integration | none | Documented; functional validation pending |
| `PUT /v1/admin/integrations/{key}` | admin | IntegrationConfigInput | 200 Integration | none; step-up | Documented; functional validation pending |
| `POST /v1/admin/integrations/{key}/test-and-enable` | admin | No JSON body | 200 Integration | none; step-up | Documented; functional validation pending |
| `POST /v1/admin/integrations/{key}/disable` | admin | No JSON body | 200 Integration | none; step-up | Documented; functional validation pending |
| `GET /v1/admin/sso-connections` | admin | No JSON body | 200 SsoConnectionPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/sso-connections` | admin | SsoConnectionInput | 201 SsoConnection | none; step-up | Documented; functional validation pending |
| `PATCH /v1/admin/sso-connections/{connectionId}` | admin | AdminSsoPatchRequest | 200 SsoConnection | none; step-up | Documented; functional validation pending |
| `DELETE /v1/admin/sso-connections/{connectionId}` | admin | No JSON body | 204 empty/redirect | none; step-up | Documented; functional validation pending |
| `GET /v1/admin/settings` | admin | No JSON body | 200 PlatformSettings | none | Anonymous response checked; authorized/runtime tests pending |
| `PATCH /v1/admin/settings` | admin | AdminSettingsPatchRequest | 200 PlatformSettings | none | Documented; functional validation pending |
| `GET /v1/admin/support/tickets` | admin | No JSON body | 200 AdminTicketRowPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/support/tickets/{ticketId}` | admin | No JSON body | 200 Ticket | none | Documented; functional validation pending |
| `PATCH /v1/admin/support/tickets/{ticketId}` | admin | AdminTicketPatchRequest | 200 Ticket | none | Documented; functional validation pending |
| `POST /v1/admin/support/tickets/{ticketId}/messages` | admin | AdminTicketReplyRequest | 201 TicketMessage | optional | Documented; functional validation pending |
| `POST /v1/admin/support/tickets/{ticketId}/solve` | admin | No JSON body | 200 Ticket | none | Documented; functional validation pending |
| `POST /v1/admin/support/tickets/{ticketId}/reopen` | admin | No JSON body | 200 Ticket | none | Documented; functional validation pending |
| `GET /v1/admin/help/articles` | admin | No JSON body | 200 AdminHelpArticlePage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/help/articles` | admin | HelpArticleInput | 201 AdminHelpArticle | none | Documented; functional validation pending |
| `PUT /v1/admin/help/articles/{articleId}` | admin | HelpArticleInput | 200 AdminHelpArticle | none | Documented; functional validation pending |
| `DELETE /v1/admin/help/articles/{articleId}` | admin | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/admin/help/categories` | admin | HelpCategoryInput | 201 HelpCategory | none | Documented; functional validation pending |
| `PATCH /v1/admin/help/categories/{categoryId}` | admin | AdminHelpCategoryPatchRequest | 200 HelpCategory | none | Documented; functional validation pending |
| `DELETE /v1/admin/help/categories/{categoryId}` | admin | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/announcements` | admin, manager@own_cohorts | No JSON body | 200 AnnouncementPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/announcements` | admin, manager@own_cohorts | AdminAnnouncementCreateRequest | 201 Announcement | required | Documented; functional validation pending |
| `GET /v1/admin/announcements/{announcementId}` | admin, manager@own_cohorts | No JSON body | 200 Announcement | none | Documented; functional validation pending |
| `PATCH /v1/admin/announcements/{announcementId}` | admin, manager@own_cohorts | AdminAnnouncementPatchRequest | 200 Announcement | none | Documented; functional validation pending |
| `DELETE /v1/admin/announcements/{announcementId}` | admin, manager@own_cohorts | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `POST /v1/admin/announcements/{announcementId}/send` | admin, manager@own_cohorts | No JSON body | 200 Announcement | none | Documented; functional validation pending |
| `GET /v1/admin/privacy-requests` | admin | No JSON body | 200 PrivacyRequestPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/privacy-requests/{requestId}` | admin | No JSON body | 200 PrivacyRequest | none | Documented; functional validation pending |
| `POST /v1/admin/privacy-requests/{requestId}/approve` | admin | No JSON body | 202 JobRef | required | Documented; functional validation pending |
| `POST /v1/admin/privacy-requests/{requestId}/reject` | admin | AdminPrivacyRejectRequest | 200 PrivacyRequest | none | Documented; functional validation pending |
| `GET /v1/admin/cohorts` | admin, manager@own_cohorts | No JSON body | 200 CohortPage | none | Anonymous response checked; authorized/runtime tests pending |
| `POST /v1/admin/cohorts` | admin, manager@own_cohorts | AdminCohortCreateRequest | 201 Cohort | required | Documented; functional validation pending |
| `GET /v1/admin/cohorts/{cohortId}` | admin, manager@own_cohorts | No JSON body | 200 Cohort | none | Documented; functional validation pending |
| `PATCH /v1/admin/cohorts/{cohortId}` | admin, manager@own_cohorts | AdminCohortPatchRequest | 200 Cohort | none | Documented; functional validation pending |
| `DELETE /v1/admin/cohorts/{cohortId}` | admin, manager@own_cohorts | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/cohorts/{cohortId}/learners` | admin, manager@own_cohorts | No JSON body | 200 CohortLearnerRowPage | none | Documented; functional validation pending |
| `POST /v1/admin/cohorts/{cohortId}/learners` | admin, manager@own_cohorts | CohortLearnersInput | 200 Cohort | optional | Documented; functional validation pending |
| `DELETE /v1/admin/cohorts/{cohortId}/learners/{userId}` | admin, manager@own_cohorts | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/cohorts/{cohortId}/learners/{userId}` | admin, manager@own_cohorts | No JSON body | 200 CohortLearnerDetail | none | Documented; functional validation pending |
| `GET /v1/admin/cohorts/{cohortId}/learners/{userId}/courses/{courseId}/progress` | admin, manager@own_cohorts | No JSON body | 200 LearnerCourseProgress | none | Documented; functional validation pending |
| `GET /v1/admin/cohorts/{cohortId}/courses` | admin, manager@own_cohorts | No JSON body | 200 CohortCoursePage | none | Documented; functional validation pending |
| `POST /v1/admin/cohorts/{cohortId}/courses` | admin, manager@own_cohorts | CohortCourseInput | 201 CohortCourse | none | Documented; functional validation pending |
| `PUT /v1/admin/cohorts/{cohortId}/courses/{courseId}/release` | admin, manager@own_cohorts | ReleaseSchedule | 200 CohortCourse | none | Documented; functional validation pending |
| `DELETE /v1/admin/cohorts/{cohortId}/courses/{courseId}` | admin, manager@own_cohorts | No JSON body | 204 empty/redirect | none | Documented; functional validation pending |
| `GET /v1/admin/cohorts/{cohortId}/activity` | admin, manager@own_cohorts | No JSON body | 200 CohortActivityPage | none | Documented; functional validation pending |
| `POST /v1/admin/cohorts/{cohortId}/messages` | admin, manager@own_cohorts | AdminCohortMessageRequest | 201 Announcement | required | Documented; functional validation pending |
| `POST /v1/admin/cohorts/{cohortId}/learners/{userId}/reminders` | admin, manager@own_cohorts | AdminReminderSendRequest | 202 Reminder | required | Documented; functional validation pending |
| `GET /v1/admin/at-risk` | admin, manager@own_cohorts | No JSON body | 200 AtRiskRowPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/reports/{type}` | admin, manager@own_cohorts | No JSON body | 200 ReportPreview | none | Documented; functional validation pending |
| `POST /v1/admin/reports/{type}/exports` | admin, manager@own_cohorts | AdminReportExportCreateRequest | 202 JobRef | required | Documented; functional validation pending |
| `GET /v1/admin/exports` | admin | No JSON body | 200 ExportPage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/certificates` | admin, manager@own_cohorts | No JSON body | 200 AdminCertificatePage | none | Anonymous response checked; authorized/runtime tests pending |
| `GET /v1/admin/certificates/{certificateId}` | admin, manager@own_cohorts | No JSON body | 200 AdminCertificate | none | Documented; functional validation pending |
| `POST /v1/admin/certificates/{certificateId}/resend` | admin, manager@own_cohorts | No JSON body | 202 Ok | none | Documented; functional validation pending |
| `GET /v1/admin/certificates/{certificateId}/pdf` | admin, manager@own_cohorts | No JSON body | 200 CertificateDownload | none | Documented; functional validation pending |
| `POST /v1/admin/certificates/{certificateId}/revoke` | admin | AdminCertificateRevokeRequest | 200 AdminCertificate | none; step-up | Documented; functional validation pending |

### Webhooks — 7 operations

| Method / path | Permissions | JSON request | Success response | Idempotency / step-up | Evidence status |
| --- | --- | --- | --- | --- | --- |
| `POST /v1/webhooks/paystack` | webhook | PaystackEvent | 200 WebhookAck | none | Documented; functional validation pending |
| `POST /v1/webhooks/zoom` | webhook | ZoomEvent | 200 WebhookAck | none | Documented; functional validation pending |
| `POST /v1/webhooks/bbb` | webhook | No JSON body | 200 WebhookAck | none | Reserved 501 by contract |
| `GET /v1/webhooks/bbb/meeting-ended` | webhook | No JSON body | 200 WebhookAck | none | Reserved 501 by contract |
| `POST /v1/webhooks/mailgun` | webhook | MailgunEvent | 200 WebhookAck | none | Reserved 501 by contract |
| `POST /v1/webhooks/aws` | webhook | AwsEvent | 200 WebhookAck | none | Reserved 501 by contract |
| `POST /v1/webhooks/plagiarism` | webhook | PlagiarismEvent | 200 WebhookAck | none | Documented; functional validation pending |

## 11. Backend completion reply template

```text
Environment + API origin:
Backend revision deployed:
Migration/worker revision:
Previously unexpected routes fixed (include request IDs):
Role accounts provisioned (credentials shared securely, not here):
Real catalogue/course/media published:
Provider services configured and test evidence:
Legal versions published:
Acceptance checklist items passed:
Known reserved/disabled features:
Remaining frontend dependencies:
```

The web team should re-run `npm --prefix web run audit:api`, the production build and authenticated browser journeys after receiving this reply. Do not close this handoff only because the API documentation page opens successfully.



---



---

## Appendix A — complete requirements coverage

This is the implementation checklist for the supplied platform requirements. **It is not a declaration that the platform meets all requirements.** The repository contains the web client and other application code; we do not have the backend repository, production infrastructure or authorized test identities for the four roles.

**December 6 evidence:** the original 41 route/status checks and expanded 67 checks now pass; 70 sampled JSON responses match the contract. This closes the previous anonymous route-response mismatch finding, not the authenticated end-to-end acceptance requirements. The contract now has 367 operations, adds Beams tokens and signed file/live-join links, and reports Zoom connected as the default provider. Catalogue/help article content remains empty and legal copy remains placeholder.

Read alongside [remaining-apis.md](remaining-apis.md) for endpoint/payload details and [instructor-flow.md](instructor-flow.md) for instructor onboarding and publishing. The public website is **https://yizelearn.com**. All examples and status statements below refer to the **web app**.

### Status meanings

- **Web implemented; E2E pending:** a real API-backed web path exists. It is not verified as working with real authenticated records or production providers yet.
- **Partial:** some screens or operations exist; named functionality is still missing.
- **Missing / contract gap:** there is no complete web feature and/or no adequate documented backend contract.
- **Infrastructure / assurance:** source inspection and a successful build cannot establish this requirement. An accountable service owner must provide test evidence.

### Functional requirements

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

### Nonfunctional requirements

| ID | Supplied requirement | Current position | Required measurable acceptance |
| --- | --- | --- | --- |
| NF-01 | Responsive desktop/mobile | Responsive public pages and workspace shells; E2E pending on content-rich screens. | Test agreed device/viewport/browser matrix, long translations/names, keyboard opening, file picker, media and payment returns. No horizontal overflow or inaccessible clipped actions. |
| NF-02 | WCAG accessibility | Accessibility work exists; **no conformance claim**. | Agree WCAG version and level (proposed target: WCAG 2.2 AA), perform automated and manual keyboard/screen-reader/contrast/zoom/reduced-motion audits, fix and document exceptions. Automated checks alone are insufficient. |
| NF-03 | HTTPS/SSL | Canonical site and API origins use HTTPS; upload helper rejects nonlocal insecure destinations. | Verify valid certs/redirects, HSTS decision, no mixed content across media/webhooks/providers and correct secure session/cookie configuration. |
| NF-04 | GDPR/CCPA privacy compliance | Privacy/legal/support API integration exists; **compliance is not established**. | Responsible owner/legal review: applicability, approved notices, consent behavior, data inventory, processors, access/export/deletion, retention, breach response, DSAR authorization and audit evidence. Complete account/admin privacy screens. |
| NF-05 | Scale to X concurrent users | **X is unspecified and no load test evidence exists.** | Stakeholder must approve peak concurrent learners, active video streams, request mix, file size, bandwidth/regions, p95 latency/error budgets, recovery objectives and test duration. Set pass/fail thresholds before testing; do not substitute an invented capacity number. |

### Integration requirements

| ID | Supplied requirement | Current position | Remaining work |
| --- | --- | --- | --- |
| IN-01 | Institutional SSO APIs | Generic federated provider `sso` and SSO configuration contracts exist. | Complete institution/domain discovery and web sign-in UX, SAML/OIDC configuration, claim/role mapping, revocation, invitation and scope tests. |
| IN-02 | SCORM/xAPI import/export | **No matching complete contract found in current OpenAPI. Not implemented.** | Define supported SCORM versions/packaging, xAPI statements/LRS, import validation/jobs, sandboxed content hosting, launch/runtime completion mapping, export permissions and failure/retry UI. Security review required before rendering uploaded packages. |
| IN-03 | Email, SMS and live tools such as Zoom | Partial: email verification/reset workflows and live provider/session APIs exist. | Zoom is now reported connected/default by /config; real session creation/join/attendance/recording/webhooks still need testing. Integrate the newly documented Beams token/device flow; existing Channels clients are a different integration. Configure email delivery and any required SMS contract/provider. No claim of SMS integration merely because email works. |

### Maintenance and support

| ID | Supplied requirement | Current position | Remaining work |
| --- | --- | --- | --- |
| MS-01 | Help centre and ticketing | API-backed guide/help search and learner tickets/replies. | Help routes are now available anonymously; publish approved articles, test tickets and attachments, complete admin moderation/replies and retention. |
| MS-02 | Feature requests and bug feedback | Web feedback form at `/dashboard/feedback`, using `POST /feedback`. | Test server persistence, consent-to-contact and triage; implement admin feedback review workflow if required. |

### Technical environment and operational assurance

| ID | Supplied requirement | Current evidence | Required delivery |
| --- | --- | --- | --- |
| TE-01 | Modular monolith, later microservice migration possible | Web client is modular; backend source is unavailable. **Backend architecture cannot be verified.** | Backend owner supplies module boundaries, dependency rules, service interfaces, transaction/job ownership and deployment diagram. Do not split into microservices solely to satisfy this note. |
| TE-02 | PostgreSQL/MySQL and cloud media storage | API describes persistent records, uploads and media workers. **This is not database/storage evidence.** | Confirm actual relational database, migrations, constraints/indexes, backups/restore, object permissions, signed URLs, retention and worker operation. |
| TE-03 | Deployable on virtual servers or containers | Next.js web production build works; live deployment uses Vercel. Backend runtime unknown. | Provide production start/runbook, env/secrets inventory, deployment artifacts/container if required, health/readiness, worker startup, migrations, rollback, logs/metrics and backup recovery evidence. |

### Instructor flow and unresolved policy

The requested role requirements establish that Instructor exists; **they do not specify how a new public visitor obtains that role**. The published API supports staff invitations and learner public signup; it does not document self-service instructor registration or applications. The earlier product question (immediate instructor workspace versus approval) remains unresolved. The web must not send an undocumented `role` to signup or grant teaching access based on a URL/localStorage flag.

The new `/teach/start` explains setup and routes actual instructors to their profile/studio. Invited instructors use `/join/{token}`. If public instructor onboarding is approved, the backend must publish a compatible account-intent/application contract and the frontend must implement its real states. Publication review remains separate from role onboarding.

### Release evidence required

1. Four real test identities through a secure channel; never commit passwords/tokens.
2. Unauthorized, wrong-role, cross-instructor and cross-cohort denial tests.
3. Instructor invite → profile → draft → media/assessment/pricing → checklist → review → admin decision → public course.
4. Learner discovery → free/paid enrollment → protected playback → quiz/assignment → grade → certification → PDF/verification.
5. Manager scoped cohort → validated bulk learners → assigned course/release schedule → real progress/report.
6. Provider and failure journeys, mobile/accessibility audit and approved load/privacy/operations evidence.
7. Each remaining row assigned to backend, frontend, infrastructure or product owner with a concrete acceptance result. Passing build/lint does not close these rows.


---

## Appendix B — instructor onboarding and publication flow

**Current authority:** live OpenAPI contract, version 1.0.0. See [requirements-status.md](requirements-status.md) and [remaining-apis.md](remaining-apis.md). The role-acquisition policy is not decided by the existence of an Instructor role in the requirements.

### Entry points

- Visitor: **Teach → Start teaching** (`/teach/start`). The page explains setup and the course-building steps.
- Existing authorized instructor: sign in using email/password or configured Google sign-in, then land in `/instructor`.
- Invited instructor: secure email link `/join/{token}` → actual invitation preview → name/password or configured SSO mode → explicit terms acceptance → real `AuthResult` → correct role workspace. Invalid/expired/revoked/accepted tokens must display backend rejection; there is no role bypass.
- New public visitor without an invitation: regular signup still creates a learner. The setup page explicitly explains that teaching enrollment is not available yet. **Do not present this as successful instructor registration.**

### Decision still required

Choose either (a) self-service instructor account/workspace, with separate course publication review, or (b) an instructor application/approval flow. The stakeholder previously deferred this decision. The contract currently provides neither public pathway. Required before enabling it:

- Approved request/response schema for account intent or applications.
- Existing learner upgrade behavior, Google new accounts (Microsoft is not currently offered in the web UI) and verified email handling.
- Actual not-started/submitted/pending/approved/rejected states if applications are chosen.
- Server-created role and explicit instructor permissions; refresh existing sessions after grant/revocation.
- User-facing notification and next action. Do not require ordinary visitors to discover an administrator's internal workflow.

### Build a course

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

### December 6 live-class and file-link contract changes

- `/config` now reports Zoom connected and selected by default. This is a configuration signal, not proof that a real class/host/recording works.
- Scheduling and rescheduling may return 409 `no_live_host_available`; explain the conflict and let the instructor choose another time or an available configured host. Preserve the required idempotency key when retrying an ambiguous create request.
- `JoinInfo` can now include `embedUrl` for an in-page Zoom Meeting SDK join. Its one-time response is `EmbedInfo` and contains credentials. Do not log/cache/persist SDK signatures, passcodes, registrant tokens or ZAK. Native external join remains separate from optional browser embedding.
- The instructor share-link endpoint returns **`shareUrl`**, not `url` or `joinUrl`. The native instructor client's field mismatch was corrected during the audit. A shareable class/app link must not be a moderator's one-time provider credential.
- Protected file-link issuance now points to signed file routes for lesson resources, certificate PDFs/previews and exports. Unsigned requests are rejected; valid owner/enrollment access and expiry/replay tests still require authenticated records.
- Public instructor self-registration/application remains absent from the contract. These live-class additions do not grant instructor roles.

### Permissions and tests

Every resource mutation must enforce instructor role, documented explicit permission and ownership on the backend. A frontend sidebar is not authorization. Never accept another instructor's course/module/lesson ID merely because a user can edit the URL. Test learners, anonymous users, wrong instructors, revoked permission and changed course states.

No role accounts or backend source were provided during this work. The new screens compile and can show real service failures, but their transactional production behavior is **not verified** until the acceptance journeys run with real accounts and services.


## Missing instructor registration and admin actions (December 7)

Public instructor registration/application is missing. Backend must specify invitation-only versus application/approval, and support inviting an existing learner into the instructor role with documented acceptance/permission behavior. There is no documented direct admin user-creation POST; the supported addition flow is `POST /v1/admin/invitations` (`email`, `role`, optional `message`). Verify delivery, acceptance, expiry, resend/revocation and audit events.

Frontend now exposes Add user on People, role selection including Instructor, optional invitation message, invitation success feedback, overview shortcuts and actionable empty states. These changes call the real invitation API. Remaining role/bulk/taxonomy/support/configuration controls need implementation against existing contracts, not invented new routes. See `backend-readiness-2026-12-07.md` for the full findings.
