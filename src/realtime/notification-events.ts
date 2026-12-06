const listeners = new Set<() => void>();
let pending: ReturnType<typeof setTimeout> | undefined;
export const NOTIFICATION_EVENTS = [
  'notification.created',
  'notification.updated',
  'notification.read',
  'notification.deleted',
];
export function invalidateNotifications() {
  if (pending) {
    return;
  }
  pending = setTimeout(() => {
    pending = undefined;
    listeners.forEach(fn => fn());
  }, 200);
}
export function subscribeNotifications(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
