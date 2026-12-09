import {firebaseConfig, vapidKey} from './firebase-config';
import {initializeApp,getApps} from 'firebase/app';
import {getMessaging,getToken,deleteToken,isSupported,onMessage} from 'firebase/messaging';
export async function messaging(){if(!firebaseConfig.apiKey||!firebaseConfig.appId||!vapidKey)throw new Error('Notifications are not configured for this deployment.');if(!await isSupported())throw new Error('Push notifications are not supported in this browser.');return getMessaging(getApps()[0]??initializeApp(firebaseConfig));}
export async function pushToken(){const m=await messaging();const registration=await navigator.serviceWorker.register('/firebase-messaging-sw.js');await navigator.serviceWorker.ready;return getToken(m,{vapidKey,serviceWorkerRegistration:registration});}
export async function removePushToken(){try{await deleteToken(await messaging());}catch{/* Server logout also invalidates the device session. */}}
export {onMessage};
