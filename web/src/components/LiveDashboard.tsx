'use client';
import Link from 'next/link';
import {useState} from 'react';
import {invalidateNotifications} from '@/lib/notification-events';
import {apiRequest, updateSessionUser} from '@/lib/session';
import {useApi, usePagedApi} from '@/lib/use-api';
import type {HomeFeed, Enrollment, Me, Notification, NotificationPreferences} from '@/lib/api-contract';
import {toCourse} from '@/lib/catalog-mapper';
import {CourseCard} from './CourseCard';
import {AccountFrame, ApiState, MoreResults} from './AccountFrame';
import s from './DashboardPage.module.css';
import grid from './LearnerDashboard.module.css';
import ws from './Workspace.module.css';

export function LiveHome() {
 const q=useApi<HomeFeed>('/me/home');
 return <AccountFrame title={q.data ? `Hi, ${q.data.greetingName}`:'Your learning'}>{!q.data?<ApiState {...q}/>:<>
 <Link className={ws.btnLink} href="/dashboard/notifications">Notifications ({q.data.unreadNotifications})</Link>
 <h2>Continue learning</h2>{q.data.continueLearning?<section className={s.progressCard}><h3>{q.data.continueLearning.courseTitle}</h3><p>{q.data.continueLearning.lessonTitle}</p><progress max="100" value={q.data.continueLearning.progressPct}/><p>{q.data.continueLearning.progressPct}% complete</p><Link className={ws.btnLink} href={`/dashboard/courses/${q.data.continueLearning.enrollmentId}`}>Resume course →</Link></section>:<p>No courses in progress. <Link className={ws.btnCompact} href="/courses">Find a course →</Link></p>}
 <h2>Recommended for you</h2><div className={grid.courseGrid}>{q.data.recommended.map(c=><CourseCard key={c.id} course={toCourse(c)}/>)}</div>{!q.data.recommended.length&&<p>No recommendations available yet.</p>}</>}</AccountFrame>
}
export function LiveEnrollments() {
 const q=usePagedApi<Enrollment>('/me/enrollments?limit=20');
 return <AccountFrame title="My courses">{!q.data?<ApiState {...q}/>:<><div className={grid.courseGrid}>{q.items.map(e=><section className={s.progressCard} key={e.id}><h2>{e.course.title}</h2><p>{e.status.replaceAll('_',' ')} · {e.completedLessons} of {e.totalLessons} lessons</p><progress max="100" value={e.progressPct}/><p>{e.progressPct}% complete</p><Link className={ws.btnLink} href={`/dashboard/courses/${e.id}`}>Open course →</Link></section>)}</div>{!q.items.length&&<p>You have not enrolled in a course yet. <Link className={ws.btnCompact} href="/courses">Browse courses →</Link></p>}<MoreResults {...q}/></>}</AccountFrame>
}
export function LiveProfile() {
 const q=useApi<Me>('/me'); const prefs=useApi<NotificationPreferences>('/me/notification-preferences');
 const[name,setName]=useState<string|null>(null); const[phone,setPhone]=useState<string|null>(null); const[message,setMessage]=useState(''); const[busy,setBusy]=useState(false);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage('');try{const me=await apiRequest<Me>('/me',{auth:true,method:'PATCH',body:{fullName:name??q.data?.fullName,phone:(phone??q.data?.phone)?.trim()||null}});updateSessionUser({fullName:me.fullName,avatarUrl:me.avatarUrl});q.reload();setMessage('Profile saved.')}catch(e){setMessage(e instanceof Error?e.message:'Unable to save.')}finally{setBusy(false)}}
 return <AccountFrame title="Profile" allowAnyRole>{!q.data?<ApiState {...q}/>:<><form className="support-form" onSubmit={save}><label>Full name<input required minLength={2} maxLength={120} value={name??q.data.fullName} onChange={e=>setName(e.target.value)}/></label><label>Email<input readOnly value={q.data.email}/></label><label>Phone<input type="tel" placeholder="+234…" value={phone??q.data.phone??''} onChange={e=>setPhone(e.target.value)}/></label><p>Joined {new Date(q.data.createdAt).toLocaleDateString()}</p><button disabled={busy} className="primary">{busy?'Saving…':'Save profile'}</button><p role="status">{message}</p></form><h2>Notification preferences</h2>{!prefs.data?<ApiState {...prefs}/>:prefs.data.items.map(p=><label className="preference-row" key={p.type}><span>{p.type.replaceAll('_',' ')}</span><input type="checkbox" checked={p.enabled} disabled={busy||p.mandatory} onChange={async e=>{setBusy(true);try{await apiRequest('/me/notification-preferences',{auth:true,method:'PUT',body:{items:[{type:p.type,enabled:e.target.checked}]}});prefs.reload()}catch(e){setMessage(e instanceof Error?e.message:'Unable to save preference.')}finally{setBusy(false)}}}/></label>)}</>}</AccountFrame>
}
export function LiveNotifications() {
 const q=usePagedApi<Notification>('/notifications?limit=20');const[error,setError]=useState(''); const[busy,setBusy]=useState(false);
 async function mark(id?:string){setBusy(true);try{await apiRequest(id?`/notifications/${id}/read`:'/notifications/read-all',{auth:true,method:'POST'});invalidateNotifications()}catch(e){setError(e instanceof Error?e.message:'Unable to update.')}finally{setBusy(false)}}
 return <AccountFrame title="Notifications" allowAnyRole>{!q.data?<ApiState {...q}/>:<><button disabled={busy||!q.items.some(n=>!n.read)} onClick={()=>mark()}>Mark all read</button>{error&&<p role="alert">{error}</p>}{q.items.map(n=><article className={s.notice} key={n.id}><div><strong>{n.title}</strong><p>{n.body}</p><time>{new Date(n.createdAt).toLocaleString()}</time>{!n.read&&<button disabled={busy} onClick={()=>mark(n.id)}>Mark read</button>}</div></article>)}{!q.items.length&&<p>No notifications yet.</p>}<MoreResults {...q}/></>}</AccountFrame>
}
