# Backend issues to fix — latest recheck

## Fixed / added since the earlier check

- Instructor applications now exist: `GET/POST /v1/me/instructor-application`, admin application list and approve/reject endpoints. Approval grants instructor access and ends existing sessions. Frontend must now connect to these routes; missing application screens are no longer a missing backend contract.
- Six categories now appear in public/admin category endpoints.
- Admin audit logs now contain events.
- Six help articles now appear in the admin list.
- All 68 expanded public/anonymous checks pass. All 27 static admin GETs return 200 and pass response-schema validation. These do not prove write operations work.

## Backend actions still needed

1. **Verify Firebase push configuration and delivery.** Beams was replaced with Firebase Cloud Messaging: `POST /v1/me/devices` now accepts device FCM tokens. Backend deployment notes now confirm the Firebase sender and service-account credentials are deployed. Supply the web/native Firebase client configuration and verify actual device delivery. The docs say pushes are silently skipped when server push is not configured, so stored notifications alone do not prove delivery. Frontend must migrate from the existing Pusher implementation. The removed Beams endpoint returning 404 is expected under this new contract.
2. **Publish the help articles.** Admin has six articles, but `/v1/help/articles` still returns zero. Publish the intended public articles, or explain/fix the visibility filtering.
3. **Replace legal placeholder content.** Terms and privacy still return test/placeholder wording. Publish approved documents and align their versions with signup/config.
4. **Publish a real course and add required tags.** Categories are populated, but public/admin courses and tags remain empty. If courses already exist, investigate production visibility/status/filtering.
5. **Provide an instructor and learner test account.** Exercise application submission, approval, session invalidation and new instructor login, then course creation/upload/review/publication. No application approval or role change was performed during this recheck.
6. **Complete a Paystack test purchase against a published course.** Payments report connected, but checkout/webhook/enrollment/receipt/refund success still needs end-to-end testing. This is an acceptance-test requirement, not a confirmed broken endpoint.
7. **Resolve integrations required for launch.** SSO, SCORM/xAPI, BBB and plagiarism report not_set_up. Zoom and email/SMS report connected; verify actual meeting/message delivery and resolve the documented Zoom plan/host limitations.

Instructor-only endpoints correctly reject an admin account. Do not remove role checks to make those requests succeed. No payment, application, role, invitation or course was changed in this audit.
