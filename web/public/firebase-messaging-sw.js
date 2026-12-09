self.addEventListener('notificationclick',event=>{event.stopImmediatePropagation();event.notification.close();const raw=event.notification.data?.FCM_MSG?.data?.url||event.notification.data?.url||'/dashboard/notifications';let url;try{url=new URL(raw,self.location.origin);if(url.origin!==self.location.origin)url=new URL('/dashboard/notifications',self.location.origin);}catch{url=new URL('/dashboard/notifications',self.location.origin);}event.waitUntil(clients.openWindow(url.href));});

/* Firebase public client configuration. No service-account credentials belong here. */
importScripts('https://www.gstatic.com/firebasejs/12.7.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.7.0/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:'AIzaSyAStwuCGP9zJl1erEm6LcSquFGxYk8IxUI',authDomain:'yizelearn.firebaseapp.com',projectId:'yizelearn',storageBucket:'yizelearn.firebasestorage.app',messagingSenderId:'440813266454',appId:'1:440813266454:web:fd4eeabf6db19e7c613737'});
firebase.messaging();
