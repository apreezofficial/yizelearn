import {loadFirebaseMessaging} from './load-firebase';
import {useEffect, useRef} from 'react';
import {Alert, AppState, PermissionsAndroid, Platform} from 'react-native';
import {request} from '../api/client';
import {session} from '../api/session';
import {invalidateNotifications} from './notification-events';

let registration: {userId: string; deviceId: string} | undefined;
let generation = 0;

/** Called before logout clears authentication. Never leave the previous account's token active. */
export async function disconnectPush() {
  generation++;
  const previous = registration;
  registration = undefined;
  if (Platform.OS !== 'android') {return;}
  await Promise.race([
    (async () => {
      if (previous && session.isSignedIn()) {
        try {await request(`/me/devices/${encodeURIComponent(previous.deviceId)}`, {method: 'DELETE'});} catch { /* Logout also invalidates the server device session. */ }
      }
      try {
        const sdk = await loadFirebaseMessaging();
        await sdk.deleteToken(sdk.getMessaging());
      } catch { /* Allow logout even if Play services is unavailable. */ }
    })(),
    new Promise<void>(resolve => setTimeout(resolve, 3000)),
  ]);
}

export function useFirebaseNotifications(userId: string | undefined, openNotifications: () => void) {
  const open = useRef(openNotifications);
  useEffect(() => {open.current = openNotifications;}, [openNotifications]);
  useEffect(() => {
    if (!userId || Platform.OS !== 'android') {return;}
    let active = true;
    let syncing = false;
    const epoch = generation;
    const stops: (() => void)[] = [];
    const current = () => active && epoch === generation && session.isSignedIn();
    async function start() {
      try {
        const sdk = await loadFirebaseMessaging();
        if (!current()) {return;}
        const messaging = sdk.getMessaging();
        async function register(token?: string) {
          if (!current() || syncing) {return;}
          syncing = true;
          try {
            const pushToken = token ?? await sdk.getToken(messaging);
            if (!current()) {return;}
            const device = await request<{id: string}>('/me/devices', {
              method: 'POST', body: {platform: 'android', pushToken, deviceName: 'yizelearn Android'},
            });
            if (current()) {registration = {userId: userId!, deviceId: device.id};}
          } finally {syncing = false;}
        }
        stops.push(sdk.onMessage(messaging, message => {
          if (!current()) {return;}
          invalidateNotifications();
          if (message.notification) {
            Alert.alert(message.notification.title || 'yizelearn', message.notification.body || 'You have a new update.', [
              {text: 'Later', style: 'cancel'}, {text: 'View', onPress: () => {if (current()) {open.current();}}},
            ]);
          }
        }));
        stops.push(sdk.onNotificationOpenedApp(messaging, () => {
          if (current()) {invalidateNotifications(); open.current();}
        }));
        stops.push(sdk.onTokenRefresh(messaging, token => {
          void (async () => {
            const allowed = Number(Platform.Version) < 33 || await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
            if (allowed) {await register(token);}
          })().catch(() => {});
        }));
        const initial = await sdk.getInitialNotification(messaging);
        if (initial && current()) {invalidateNotifications(); open.current();}
        let permitted = true;
        if (Number(Platform.Version) >= 33) {
          permitted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS) === PermissionsAndroid.RESULTS.GRANTED;
        }
        if (permitted && current()) {await register().catch(() => {});}
        if (!current()) {return;}
        const sub = AppState.addEventListener('change', state => {
          if (state !== 'active' || !current()) {return;}
          invalidateNotifications();
          void (async () => {
            const allowed = Number(Platform.Version) < 33 || await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
            if (allowed) {await register();}
          })().catch(() => {});
        });
        stops.push(() => sub.remove());
      } catch {
        // Missing Play services or a temporary network failure must not block learning.
      }
    }
    void start();
    return () => {active = false; stops.forEach(stop => stop());};
  }, [userId]);
}
