'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {BellIcon,CheckIcon,XMarkIcon} from '@heroicons/react/24/solid';
import s from './FirebasePush.module.css';
import {apiRequest,getSession,useSession} from '@/lib/session';
import {invalidateNotifications} from '@/lib/notification-events';
import {messaging,onMessage,pushToken,removePushToken} from '@/lib/firebase-push';
const shownInvitations = new Set<string>();
export function FirebasePush(){const session=useSession();const path=usePathname();const inviteHere=['/dashboard','/instructor','/admin','/manager'].some(prefix=>path===prefix||path.startsWith(prefix+'/'));const id=session?.user.id;const[status,setStatus]=useState('');const[busy,setBusy]=useState(false);const[enabled,setEnabled]=useState('');const[dismissed,setDismissed]=useState('');const[invitationSession,setInvitationSession]=useState<unknown>(null);
 useEffect(()=>{if(!id)return;let off:(()=>void)|undefined;let stopped=false;messaging().then(m=>{if(!stopped)off=onMessage(m,()=>invalidateNotifications());}).catch(()=>{});return()=>{stopped=true;off?.();};},[id]);
 useEffect(()=>{
  if(!id||!inviteHere)return;
  // Defer the browser-storage check until after hydration. Cancel on account changes.
  const timer=window.setTimeout(()=>{
   const key=`yz-push-invitation-shown:${id}`;
   let shown=shownInvitations.has(id);
   try{shown=shown||localStorage.getItem(key)==='1';}catch{/* Keep the once-per-session fallback when storage is unavailable. */}
   if(shown)return;
   shownInvitations.add(id);
   try{localStorage.setItem(key,'1');}catch{/* In-memory tracking still prevents repeat invitations in this session. */}
   setInvitationSession(session);
  },0);
  return()=>window.clearTimeout(timer);
 },[id,session,inviteHere]);
 if(!id||!inviteHere||invitationSession!==session||dismissed===id)return null;
 return <aside className={s.card} aria-label="Push notifications"><button className={s.close} aria-label="Dismiss notification invitation" disabled={busy} onClick={()=>setDismissed(id)}><XMarkIcon/></button><div className={s.icon}>{enabled===id?<CheckIcon/>:<BellIcon/>}</div><div className={s.copy}><span className={s.eyebrow}>YOUR LEARNING, IN THE LOOP</span><h2>{enabled===id?'You’re all set':'Never miss a moment.'}</h2><p>{enabled===id?'Updates will reach this browser.':'Get course updates, new messages and helpful reminders, right when they matter.'}</p></div><div className={s.actions}><button className={s.primary} disabled={busy||enabled===id} onClick={async()=>{setBusy(true);setStatus('');try{if(!('Notification' in window))throw new Error('This browser does not support notifications.');if(Notification.permission==='denied')throw new Error('Notifications are blocked for this site. Open your browser’s site settings, allow Notifications, then try again.');const permission=await Notification.requestPermission();if(permission!=='granted')throw new Error('Notifications are blocked. You can change this in browser settings.');const token=await pushToken();if(getSession()?.user.id!==id){await removePushToken();return;}const device=await apiRequest<{id:string}>('/me/devices',{auth:true,method:'POST',body:{platform:'web',pushToken:token,deviceName:'Web browser'}});try{sessionStorage.setItem(`yz-push-device:${id}`,device.id);}catch{}if(getSession()?.user.id===id){setEnabled(id);setStatus('Notifications enabled on this browser.');}}catch(e){setStatus(e instanceof Error?e.message:'Unable to enable notifications.');}finally{setBusy(false);}}}>{busy?'Connecting notifications…':enabled===id?'Notifications enabled':'Enable notifications'}</button>{enabled!==id&&<button className={s.later} disabled={busy} onClick={()=>setDismissed(id)}>Maybe later</button>}</div>{status&&<p role="status" className={s.status}>{status}</p>}</aside>;
}
