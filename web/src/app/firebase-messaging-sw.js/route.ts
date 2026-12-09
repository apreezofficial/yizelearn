import {firebaseConfig} from '@/lib/firebase-config';
export async function GET() {
  const source = "self.addEventListener('notificationclick',event=>{event.stopImmediatePropagation();event.notification.close();const raw=event.notification.data?.FCM_MSG?.data?.url||event.notification.data?.url||'/dashboard/notifications';let url;try{url=new URL(raw,self.location.origin);if(url.origin!==self.location.origin)url=new URL('/dashboard/notifications',self.location.origin);}catch{url=new URL('/dashboard/notifications',self.location.origin);}event.waitUntil(clients.openWindow(url.href));});" + '\n' +
    "importScripts('https://www.gstatic.com/firebasejs/12.7.0/firebase-app-compat.js');\n" +
    "importScripts('https://www.gstatic.com/firebasejs/12.7.0/firebase-messaging-compat.js');\n" +
    `firebase.initializeApp(${JSON.stringify(firebaseConfig)});firebase.messaging();`;
  return new Response(source, {headers: {'Content-Type': 'application/javascript', 'Cache-Control': 'no-cache'}});
}
