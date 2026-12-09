import {initializeApp,getApps} from 'firebase/app';
import {getMessaging,getToken,deleteToken,isSupported,onMessage} from 'firebase/messaging';
export const firebaseConfig={apiKey:'AIzaSyAStwuCGP9zJl1erEm6LcSquFGxYk8IxUI',authDomain:'yizelearn.firebaseapp.com',projectId:'yizelearn',storageBucket:'yizelearn.firebasestorage.app',messagingSenderId:'440813266454',appId:'1:440813266454:web:fd4eeabf6db19e7c613737'};
const vapidKey='BMeLGzEGumzGovOTqiukl54jPhmFRySxhXxQwVTEEW7lUjj9QfknfzssRXwkugfj-6jA5x43dod6i9IY43XX5x4';
export async function messaging(){if(!await isSupported())throw new Error('Push notifications are not supported in this browser.');return getMessaging(getApps()[0]??initializeApp(firebaseConfig));}
export async function pushToken(){const m=await messaging();const registration=await navigator.serviceWorker.register('/firebase-messaging-sw.js');await navigator.serviceWorker.ready;return getToken(m,{vapidKey,serviceWorkerRegistration:registration});}
export async function removePushToken(){try{await deleteToken(await messaging());}catch{/* Server logout also invalidates the device session. */}}
export {onMessage};
