// Realtime messages invalidate REST data; they never create notifications or unread counts locally.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
export const NOTIFICATION_EVENTS = [
  'notification.created',
  'notification.updated',
  'notification.read',
  'notification.deleted',
];
export function invalidateNotifications() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = undefined;
    listeners.forEach(fn => fn());
  }, 200);
}
export function subscribeNotifications(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
