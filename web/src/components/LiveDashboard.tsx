'use client';
import {GoOut, GoRight} from '@/components/Glyph';
import {formatDate, formatDateTime, words} from '@/lib/format';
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
import {PrivacyControls} from './PrivacyControls';

export function LiveHome() {
 const q=useApi<HomeFeed>('/me/home');
 return <AccountFrame title={q.data ? `Hi, ${q.data.greetingName}`:'Your learning'}>{!q.data?<ApiState {...q} shape="stats" />:<>
 <Link className={ws.btnLink} href="/dashboard/notifications">Notifications ({q.data.unreadNotifications})</Link>
 <h2>Continue learning</h2>{q.data.continueLearning?<section className={s.progressCard}><h3>{q.data.continueLearning.courseTitle}</h3><p>{q.data.continueLearning.lessonTitle}</p><progress max="100" value={q.data.continueLearning.progressPct}/><p>{q.data.continueLearning.progressPct}% complete</p><Link className={ws.btnLink} href={`/dashboard/courses/${q.data.continueLearning.enrollmentId}`}>Resume course<GoRight /></Link></section>:<p>No courses in progress. <Link className={ws.btnCompact} href="/courses">Find a course<GoRight /></Link></p>}
 <h2>Recommended for you</h2><div className={grid.courseGrid}>{q.data.recommended.map(c=><CourseCard key={c.id} course={toCourse(c)}/>)}</div>{!q.data.recommended.length&&<p>No recommendations available yet.</p>}</>}</AccountFrame>
}
export function LiveEnrollments() {
 const q=usePagedApi<Enrollment>('/me/enrollments?limit=20');
 return <AccountFrame title="My courses">{!q.data?<ApiState {...q} shape="cards" />:<><div className={grid.courseGrid}>{q.items.map(e=><section className={s.progressCard} key={e.id}><h2>{e.course.title}</h2><p>{words(e.status)} · {e.completedLessons} of {e.totalLessons} lessons</p><progress max="100" value={e.progressPct}/><p>{e.progressPct}% complete</p><Link className={ws.btnLink} href={`/dashboard/courses/${e.id}`}>Open course<GoRight /></Link></section>)}</div>{!q.items.length&&<p>You have not enrolled in a course yet. <Link className={ws.btnCompact} href="/courses">Browse courses<GoRight /></Link></p>}<MoreResults {...q}/></>}</AccountFrame>
}
export function LiveProfile() {
  const q = useApi<Me>('/me');
  const prefs = useApi<NotificationPreferences>('/me/notification-preferences');
  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [prefMessage, setPrefMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const me = await apiRequest<Me>('/me', {
        auth: true,
        method: 'PATCH',
        body: {
          fullName: (name ?? q.data?.fullName ?? '').trim(),
          phone: (phone ?? q.data?.phone)?.trim() || null,
        },
      });
      updateSessionUser({ fullName: me.fullName, avatarUrl: me.avatarUrl });
      q.reload();
      setMessage('Profile saved.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to save.');
    } finally {
      setBusy(false);
    }
  }

  const initials = q.data?.fullName
    .split(/\s+/)
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AccountFrame
      title="Profile"
      description="Manage your personal details and how yizelearn notifies you."
      allowAnyRole
    >
      {!q.data ? (
        <ApiState {...q} shape="form" />
      ) : (
        <div className={s.profileStack}>
          <section className={s.profileCard}>
            <div className={s.profileBanner}>
              <div className={s.avatar}>{initials}</div>
              <div className={s.profileMeta}>
                <h2>{q.data.fullName}</h2>
                <p>
                  {q.data.email} · Joined{' '}
                  {formatDate(q.data.createdAt)}
                </p>
              </div>
              <span className={s.rolePill}>{q.data.role}</span>
            </div>

            {q.data.role === 'instructor' && (
              <div className={s.profileLinks}>
                <Link className={ws.btnLink} href="/instructor/profile">
                  Edit teaching profile<GoRight />
                </Link>
                <Link
                  className={ws.btnLink}
                  href={`/instructors/${encodeURIComponent(q.data.id)}`}
                >
                  View public profile<GoOut />
                </Link>
              </div>
            )}

            <form className={s.profileForm} onSubmit={save}>
              <div className={s.profileGrid}>
                <label>
                  <span>Full name</span>
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={name ?? q.data.fullName}
                    onChange={e => setName(e.target.value)}
                  />
                </label>
                <label>
                  <span>Email (read-only)</span>
                  <input readOnly value={q.data.email} style={{ opacity: 0.72, cursor: 'not-allowed' }} />
                </label>
                <label>
                  <span>Phone</span>
                  <input
                    type="tel"
                    placeholder="+234…"
                    value={phone ?? q.data.phone ?? ''}
                    onChange={e => setPhone(e.target.value)}
                  />
                </label>
              </div>
              <div className={s.profileActions}>
                <button disabled={busy} className="primary">
                  {busy ? 'Saving…' : 'Save profile'}
                </button>
                {message && (
                  <p className={s.saveNote} role="status">
                    {message}
                  </p>
                )}
              </div>
            </form>
          </section>

          <section className={s.profileCard}>
            <div className={s.prefHeader}>
              <div>
                <h2>Notification preferences</h2>
                <p>Choose which updates you want to receive. Required account alerts stay on.</p>
              </div>
              {prefMessage && (
                <span className={s.saveNote} role="status">
                  {prefMessage}
                </span>
              )}
            </div>
            {!prefs.data ? (
              <ApiState {...prefs} shape="form" />
            ) : (
              <div className={s.prefGrid}>
                {prefs.data.items.map(p => {
                  const label = p.type
                    .replaceAll('_', ' ')
                    .replace(/^\w/, c => c.toUpperCase());
                  return (
                    <label
                      className={`${s.prefRow} ${p.mandatory ? s.prefLocked : ''}`}
                      key={p.type}
                    >
                      <span className={s.prefText}>
                        <strong>{label}</strong>
                        {p.mandatory && <small>Required</small>}
                      </span>
                      <input
                        className={s.switchInput}
                        type="checkbox"
                        checked={p.enabled}
                        disabled={busy || p.mandatory}
                        onChange={async e => {
                          setBusy(true);
                          setPrefMessage('');
                          try {
                            await apiRequest('/me/notification-preferences', {
                              auth: true,
                              method: 'PUT',
                              body: {
                                items: [
                                  { type: p.type, enabled: e.target.checked },
                                ],
                              },
                            });
                            prefs.reload();
                            setPrefMessage('Preferences saved.');
                          } catch (err) {
                            setPrefMessage(
                              err instanceof Error
                                ? err.message
                                : 'Unable to save preference.',
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </section>
          <PrivacyControls />
        </div>
      )}
    </AccountFrame>
  );
}
export function LiveNotifications() {
 const q=usePagedApi<Notification>('/notifications?limit=20');const[error,setError]=useState(''); const[busy,setBusy]=useState(false);
 async function mark(id?:string){setBusy(true);try{await apiRequest(id?`/notifications/${id}/read`:'/notifications/read-all',{auth:true,method:'POST'});invalidateNotifications()}catch(e){setError(e instanceof Error?e.message:'Unable to update.')}finally{setBusy(false)}}
 return <AccountFrame title="Notifications" allowAnyRole>{!q.data?<ApiState {...q}/>:<><button disabled={busy||!q.items.some(n=>!n.read)} onClick={()=>mark()}>Mark all read</button>{error&&<p role="alert">{error}</p>}{q.items.map(n=><article className={s.notice} key={n.id}><div><strong>{n.title}</strong><p>{n.body}</p><time>{formatDateTime(n.createdAt)}</time>{!n.read&&<button disabled={busy} onClick={()=>mark(n.id)}>Mark read</button>}</div></article>)}{!q.items.length&&<p>No notifications yet.</p>}<MoreResults {...q}/></>}</AccountFrame>
}
