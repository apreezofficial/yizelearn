import type { NotificationPage } from './useNotificationFeed';
import { API_BASE_URL, request } from '../api/client';
import { session } from '../api/session';
export const canUseRealtimeSession = () =>
  session.isSignedIn() && !API_BASE_URL.includes('example.com');
export const authorizeNotificationChannel = (
  path: string,
  socketId: string,
  channel: string,
) =>
  request<{ auth: string }>(path, {
    method: 'POST',
    body: { socket_id: socketId, channel_name: channel },
  });
export const onSessionEnded = (listener: () => void) =>
  session.subscribe(signedIn => {
    if (!signedIn) {
      listener();
    }
  });

export const loadNotificationPage = (cursor?: string) =>
  request<NotificationPage>(
    '/notifications?limit=20' +
      (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''),
  );
export const markNotificationRead = (id?: string) =>
  request<void>(
    id
      ? `/notifications/${encodeURIComponent(id)}/read`
      : '/notifications/read-all',
    { method: 'POST' },
  );
