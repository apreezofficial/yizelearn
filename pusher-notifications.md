# Pusher notifications — frontend installation and backend contract

> **December 9, 2026:** the team uses Firebase (FCM) for push, so the Pusher Beams parts below are superseded. See "Push notifications: Firebase" in [remaining-apis.md](remaining-apis.md). Pusher Channels (live in-app updates) is a separate question and is not affected.

## December 6 contract update — important distinction

The live backend now documents **Pusher Beams** through `GET /v1/me/beams-token`. The anonymous route check returns 401 as expected. This is a different product/protocol from the **Pusher Channels** clients already installed below. Installing Channels does not implement Beams device registration or background/browser push.

The new documented route accepts an optional `user_id` query value, which must equal the authenticated user's own UUID, and returns HTTP 200 JSON `{"token":"<Beams JWT>"}`. The contract says the token is scoped to that user, signed server-side and valid for 12 hours; it describes 503 when Beams is unconfigured. Authenticated issuance, identity rejection, provider configuration and actual delivery remain untested without role accounts and provider settings. Never log or persist the returned token unnecessarily.

**Next frontend/backend work for the documented Beams design:** provide the public Beams instance ID, integrate the appropriate Beams/device-push clients and website service worker where needed, obtain tokens with the current bearer session, handle permission/device registration, logout/account-switch cleanup, delivery/open deep links and iOS/Android push-provider configuration. Preserve REST notification records/read state as authoritative. No Beams SDK/service worker was installed or enabled by this documentation audit.

**Do not treat the proposed Channels auth route below as a missing endpoint in the Beams contract.** `/v1/realtime/pusher/auth` remains an optional proposal only if Channels realtime invalidation is also wanted alongside Beams. Confirm whether the product wants Beams only or both before enabling Channels or asking the backend to implement that proposal.

## Installed scope

- Main website (`yizelearn/web`): `pusher-js` **8.6.0**.
- Student React Native app (`yizelearn`), instructor app (`yizelearn-instructor`) and admin app (`yizelearn-admin`): official `@pusher/pusher-websocket-react-native` **1.3.6**.
- iOS Pod installation completed for all three apps, including PusherSwift. The existing bundled Ruby environment could not resolve CocoaPods, so installation used the available system `pod` 1.17.0.
- Android uses React Native autolinking; rebuild the apps after installing the SDK. Successful Pod installation and TypeScript checks are not proof of a complete signed native build.
- The legacy `yizelearn-admin/web` template is not the maintained public website and was not modified. The maintained web app is `yizelearn/web`.

This implements **Pusher Channels for live, in-app updates**. It does not implement OS/browser push delivery while the app is closed. Pusher Beams/FCM/APNs, device registration, notification permissions, deep-link handling and background delivery are a separate integration. Do not advertise background/lock-screen delivery as enabled.

## Frontend configuration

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

## Optional Channels backend work — not the Beams authentication contract

The current OpenAPI has a Beams token route, but no Channels private-channel authorizer. Only if Channels is also required, agree and publish the following addition before enabling the existing Channels client configuration:

### `POST /v1/realtime/pusher/auth`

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

## Channel and event convention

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

## REST remains authoritative

Ensure these existing routes actually work:

- `GET /v1/notifications?limit=20&cursor=...` → `{data, page:{hasMore,nextCursor}}`.
- `POST /v1/notifications/{id}/read`.
- `POST /v1/notifications/read-all`.
- `GET /v1/notifications/unread-count` and unread counts in `/me/home` must agree with persisted state.
- Notification records use the documented `id`, `category`, `title`, nullable `body`, `createdAt`, `read` and `target` fields.

Web notification lists and learner home counts refresh on matching events. Student, instructor and admin mobile notification screens use a common real REST feed and pagination/read mutations. The student notification screen no longer uses its old static notice list. The admin bell opens Notifications rather than Audit log.

Callbacks are coalesced over 200 ms to avoid fetching once for every burst event. Each successful private subscription also refreshes data to recover missed messages. Mobile apps disconnect when backgrounded and reconnect when foregrounded. Website focus/online recovery refetches REST data. Logout/unmount disconnects and stale callbacks cannot authorize a new account's subscription.

## Existing admin app blocker

The standalone native admin app still has a pre-existing placeholder API origin (`api.example.com`) and development mock-auth path. This integration does **not** replace the full admin authentication/data stack. Its realtime adapter refuses connections while the API origin is a placeholder, the token is a mock token or there is no real user identity. Configure real compatible admin authentication and backend data before treating this app as live.

## Security and operational acceptance

- Backend authorization rejects anonymous, expired/revoked, suspended and cross-user requests. Test all four roles.
- A logged-in user receives only their private events. Logging out, switching users, backgrounding, reconnecting and token refresh do not duplicate or leak subscriptions.
- Private-channel authorization alone does not revoke an already-open connection. Define and test server-side session/account revocation, event publication authorization and any additional Pusher user-auth/connection-termination mechanism needed for immediate revocation. That mechanism is not implemented by merely installing these clients.
- A persisted notification appears once in REST; a burst, repeated event or reconnect does not manufacture duplicates or unread counts.
- Read/read-all changes propagate to the user's other apps through committed backend events.
- Offline/reconnect gaps recover from REST/cursor data. Pusher is not the durable notification database.
- Gateway failures, forbidden channels and missing configuration must not show fake delivery success. No token, signature or notification body should be logged client-side.
- Only enable production after real account and provider tests. No live delivery test was possible without the real Pusher key/cluster and deployed authorization/publishing service.

## References

[Official React Native SDK](https://github.com/pusher/pusher-websocket-react-native), [React Native quick start](https://pusher.com/docs/channels/getting_started/react-native/), [private-channel authorization](https://pusher.com/docs/channels/server_api/authorizing-users/).
