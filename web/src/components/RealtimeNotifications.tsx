'use client';
import { useEffect } from 'react';
import { apiRequest, getSession, useSession } from '@/lib/session';
import {
  invalidateNotifications,
  NOTIFICATION_EVENTS,
} from '@/lib/notification-events';

const appKey = process.env.NEXT_PUBLIC_PUSHER_APP_KEY;
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
// This proposed backend route must be implemented before enabling Pusher.
const authPath =
  process.env.NEXT_PUBLIC_PUSHER_AUTH_PATH || '/realtime/pusher/auth';

export function RealtimeNotifications() {
  const session = useSession();
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    const sync = () => {
      if (document.visibilityState === 'visible') invalidateNotifications();
    };
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.removeEventListener('online', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [userId]);
  useEffect(() => {
    if (!userId || !appKey || !cluster || !/^\/[a-zA-Z0-9/_-]+$/.test(authPath))
      return;
    let cancelled = false;
    let disconnect: (() => void) | undefined;
    const current = () => !cancelled && getSession()?.user.id === userId;
    const channelName = `private-user.${userId}`;
    void import('pusher-js')
      .then(({ default: Pusher }) => {
        if (!current()) return;
        const pusher = new Pusher(appKey, {
          cluster,
          forceTLS: true,
          channelAuthorization: {
            customHandler: ({ socketId, channelName: requested }, callback) => {
              if (!current() || requested !== channelName) {
                callback(
                  new Error('This notification subscription has ended.'),
                  null,
                );
                return;
              }
              apiRequest<{ auth: string }>(authPath, {
                auth: true,
                method: 'POST',
                body: { socket_id: socketId, channel_name: requested },
              }).then(
                data => {
                  if (!current())
                    return callback(
                      new Error('The signed-in account changed.'),
                      null,
                    );
                  if (
                    typeof data.auth !== 'string' ||
                    !data.auth.startsWith(appKey + ':')
                  )
                    return callback(
                      new Error('Invalid channel authorization.'),
                      null,
                    );
                  callback(null, { auth: data.auth });
                },
                () =>
                  callback(
                    new Error('Notification channel authorization failed.'),
                    null,
                  ),
              );
            },
          },
        });
        const channel = pusher.subscribe(channelName);
        const refresh = () => {
          if (current()) invalidateNotifications();
        };
        for (const event of NOTIFICATION_EVENTS) channel.bind(event, refresh);
        // Refetch after each successful subscription, including reconnects, to recover missed messages.
        channel.bind('pusher:subscription_succeeded', refresh);
        disconnect = () => {
          channel.unbind_all();
          pusher.unsubscribe(channelName);
          pusher.disconnect();
        };
        if (cancelled) disconnect();
      })
      .catch(() => {
        /* REST notifications remain available when the optional realtime client cannot load. */
      });
    return () => {
      cancelled = true;
      disconnect?.();
    };
  }, [userId]);
  return null;
}
