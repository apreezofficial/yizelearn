# API and payment recheck — December 8, 2026

## Confirmed results

- Contract: 367 operations / 300 paths, version 1.0.0. No added/removed operations or schema changes; the booking join description changed.
- Public/anonymous checks: 41 matched and 67 expanded checks passed.
- Response schemas: 70 public/anonymous responses and 26 authenticated admin responses passed.
- Authenticated admin: login succeeds, all 26 static admin GET routes return 200. Instructor/learner-only routes reject the admin role with 403, as expected.
- **Paystack is now connected and enabled.** This supersedes the previous report's not-configured status. No checkout, charge, refund or financial transaction was executed during this audit.
- Zoom and email/SMS report connected. SSO, SCORM/xAPI, BBB and plagiarism integrations still report not set up.
- **Beams remains unavailable:** authenticated `/v1/me/beams-token` returns 503.
- Public course/category collections and help articles remain empty. Legal documents still contain placeholder/testing wording.
- No instructor registration/application contract was added. Instructor role and course-write flows still need a legitimate instructor test account/invitation.

## Payment frontend changes

Student native app:

- Installed `react-native-inappbrowser-reborn` (Safari modal on iOS / Custom Tabs on Android), with iOS pods installed.
- Checkout no longer uses locally invented payment success or collects raw card details. The backend creates the order and returns provider instructions.
- Card checkout opens a secure HTTPS provider URL inside the app. Bank transfer instructions use the server-issued account/amount/reference/expiry when supplied.
- `yizelearn://payment` is registered on Android/iOS. Existing iOS SceneDelegate forwards URLs. A return URL only closes the browser; it does not prove payment success.
- A closed/cancelled browser is followed by backend status polling, up to the documented limit. No course unlock or receipt is inferred from a redirect parameter.
- The same order is retained when returning to checkout during the app session. Ambiguous order-creation retries reuse the idempotency key while that checkout screen is mounted. Restart recovery/persistent native authentication are not implemented by this change.
- Existing Orders/Payments remains the place to review past payments. Receipt data comes from the authenticated receipt endpoint.

Website:

- Hosted payment continues in the same browser tab, preserving the provider's own security/UI. It is not embedded in an iframe.
- The return flow reopens the account's last order and polls the API for confirmation. Order IDs are hints, never payment proof, and the backend authorizes every fetch.
- Added a branded receipt with real total/currency, number, issue date, method, masked last four digits and course titles where available. Email delivery is shown only when the API supplies `emailedAt`.
- Web supports printing/saving the displayed receipt; mobile supports sharing details. Official PDF links are freshly requested, use HTTPS, and stay separate from frontend-rendered receipt layouts. The backend-generated PDF design is unchanged.

## Remaining acceptance test

With an authorized learner and a published purchasable course, test card/transfer checkout, provider cancellation, app return, delayed webhook, pending/retry behaviour, confirmed enrollment and receipt retrieval. Test in Paystack test mode first. This audit does not claim successful payment without that journey.

Native instructor/admin apps do not take learner course payments; this change targets student checkout and website orders. The separate native admin prototype limitations remain documented in the December 7 handoff.

Evidence: `web/docs/api-contract-diff.json`, `api-audit.json`, `api-audit-expanded.json`, `api-response-schema-audit.json`, `admin-authenticated-api-audit.json`, `admin-response-schema-audit.json` and `integration-readiness-2026-12-08.json`.

## Verification so far

- Student app TypeScript passes after excluding the unrelated untracked `lumora-ai` workspace from this app's project. Jest also excludes that unrelated project's Playwright tests.
- 38 unit tests pass, including six focused payment-flow/receipt checks for HTTPS URLs, cancellation/pending state, duplicate taps and return-link cleanup.
- Website production build and lint pass. New payment/receipt native components pass ESLint (existing root App unused prototype component warnings are outside this change).
- iOS pod installation succeeds. Native simulator compilation is checked separately; installation alone is not device testing. Android device/browser behaviour and a real provider transaction remain unverified.

Receipt visual review was attempted using a separate placeholder-only local layout preview; the browser surface failed to attach. No real paid receipt exists in the tested account. Visual/device acceptance remains outstanding.

Payment history totals are now grouped by the API currency and labelled as the currently loaded list, rather than mixing currencies or claiming a lifetime total from one page of results.

## Final native compilation result

iOS arm64 simulator Debug build **succeeded** with the installed in-app browser pod (`xcodebuild`, code signing disabled). This confirms native compilation/linking, not a completed provider transaction or Android device test. The earlier generic dual-architecture build was interrupted and replaced with this successful focused build.
