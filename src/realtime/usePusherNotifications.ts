import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { Pusher } from '@pusher/pusher-websocket-react-native';
import { loadPusher } from './load-pusher';
import { PUSHER_CONFIG } from './config';
import {
  NOTIFICATION_EVENTS,
  invalidateNotifications,
} from './notification-events';
import {
  authorizeNotificationChannel,
  canUseRealtimeSession,
  onSessionEnded,
} from './session-adapter';

let generation = 0;
let work: Promise<void> = Promise.resolve();
let active: { client: Pusher; channel: string } | undefined;
async function disconnect() {
  const old = active;
  active = undefined;
  if (!old) {
    return;
  }
  try {
    await old.client.unsubscribe({ channelName: old.channel });
  } catch {
    /* Connection may already be gone. */
  }
  try {
    await old.client.disconnect();
  } finally {
    await old.client.reset();
  }
}
function schedule(userId?: string) {
  const ticket = ++generation;
  work = work
    .catch(() => undefined)
    .then(async () => {
      await disconnect();
      if (
        ticket !== generation ||
        !userId ||
        !PUSHER_CONFIG.enabled ||
        !PUSHER_CONFIG.appKey ||
        !PUSHER_CONFIG.cluster ||
        !canUseRealtimeSession()
      ) {
        return;
      }
      if (!/^[0-9a-f-]{36}$/i.test(userId)) {
        return;
      }
      const { Pusher: SDK } = await loadPusher();
      if (ticket !== generation || !canUseRealtimeSession()) {
        return;
      }
      const client = SDK.getInstance();
      const channel = `private-user.${userId}`;
      active = { client, channel };
      const current = () => ticket === generation && canUseRealtimeSession();
      await client.init({
        apiKey: PUSHER_CONFIG.appKey,
        cluster: PUSHER_CONFIG.cluster,
        useTLS: true,
        onAuthorizer: async (requested, socketId) => {
          if (!current() || requested !== channel) {
            throw new Error('Notification subscription has ended.');
          }
          const result = await authorizeNotificationChannel(
            PUSHER_CONFIG.authorizationPath,
            socketId,
            requested,
          );
          if (
            !current() ||
            typeof result.auth !== 'string' ||
            !result.auth.startsWith(PUSHER_CONFIG.appKey + ':')
          ) {
            throw new Error('Notification authorization failed.');
          }
          return { auth: result.auth };
        },
        onSubscriptionSucceeded: name => {
          if (current() && name === channel) {
            invalidateNotifications();
          }
        },
        onEvent: event => {
          if (
            current() &&
            event.channelName === channel &&
            NOTIFICATION_EVENTS.includes(event.eventName)
          ) {
            invalidateNotifications();
          }
        },
        // REST remains the source of truth; never turn a transport failure into a fake notification.
        onError: () => undefined,
        onSubscriptionError: () => undefined,
      });
      if (!current()) {
        return;
      }
      await client.subscribe({ channelName: channel });
      if (current()) {
        await client.connect();
      }
    })
    .catch(async () => {
      await disconnect().catch(() => undefined);
    });
}

/** Mount once in the application shell. Backgrounding/logout closes the private subscription. */
export function usePusherNotifications(userId?: string) {
  const [foreground, setForeground] = useState(
    AppState.currentState === 'active' || AppState.currentState == null,
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', state =>
      setForeground(state === 'active'),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    schedule(foreground ? userId : undefined);
    if (foreground && userId) {
      invalidateNotifications();
    }
    return () => schedule();
  }, [userId, foreground]);
  useEffect(() => onSessionEnded(() => schedule()), []);
}
