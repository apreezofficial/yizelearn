'use client';
import {GoRight} from '@/components/Glyph';
import {formatDate, words} from '@/lib/format';
import {CustomSelect} from './CustomSelect';
import Link from 'next/link';
import {useState} from 'react';
import {apiRequest, useSession} from '@/lib/session';
import {useApi, usePagedApi} from '@/lib/use-api';
import {AccountFrame, ApiState, MoreResults} from './AccountFrame';
import {useAction} from './LiveClasses';
import s from './DashboardPage.module.css';
import ws from './Workspace.module.css';

type Application = {id: string; status: 'pending' | 'approved' | 'rejected'; headline: string; bio: string; topics: string; website: string | null; decisionNote: string | null; decidedAt: string | null; createdAt: string};
type Mine = {application: Application | null; canApply: boolean};
type Reviewed = Application & {applicant: {fullName: string; email: string}; decidedByName: string | null};

const day = (iso: string) => formatDate(iso);
const webLink = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null); // never render another scheme as a link

/** For a signed-in learner on /teach/start: apply, or see where the application stands. */
export function ApplyToTeach() {
  const q = useApi<Mine>('/me/instructor-application');
  const a = useAction();
  if (!q.data) return <ApiState {...q} />;
  const {application: app, canApply} = q.data;
  if (app?.status === 'pending') return <>
    <p>Your application is with our team. We email you when it is decided. You can keep learning in the meantime.</p>
    <p><b>{app.headline}</b><br />Sent {day(app.createdAt)}</p>
    <Link className={ws.btnLink} href="/dashboard">Go to my learning account<GoRight /></Link>
  </>;
  if (app?.status === 'approved') return <>
    <p>Your application was approved. Log in again to open your teaching workspace.</p>
    <Link className="primary" href="/login">Log in again</Link>
  </>;
  if (!canApply) return null;
  return <form className="support-form" onSubmit={e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const website = String(f.get('website')).trim();
    a.run(async () => { await apiRequest('/me/instructor-application', {auth: true, method: 'POST', body: {headline: String(f.get('headline')).trim(), topics: String(f.get('topics')).trim(), bio: String(f.get('bio')).trim(), ...(website ? {website} : {})}}); q.reload(); });
  }}>
    {app?.status === 'rejected' && <p role="status">Your last application was not approved{app.decisionNote ? `: ${app.decisionNote}` : '.'} You can apply again.</p>}
    <p>Tell us about yourself. Our team reads every application and replies by email.</p>
    <label>In one line, who are you?<input name="headline" required minLength={3} maxLength={120} placeholder="Photographer and animation teacher" /></label>
    <label>What would you like to teach?<textarea name="topics" required minLength={3} maxLength={500} rows={3} /></label>
    <label>Your experience<textarea name="bio" required minLength={20} maxLength={2000} rows={6} /></label>
    <label>A link to your work (optional)<input name="website" type="url" maxLength={300} placeholder="https://" /></label>
    <button className="primary" disabled={a.busy}>{a.busy ? 'Sending…' : 'Send my application'}</button>
    {a.error && <p role="alert">{a.error}</p>}
  </form>;
}

function Decision({app, onDone}: {app: Reviewed; onDone: () => void}) {
  const [note, setNote] = useState('');
  const a = useAction();
  const decide = (what: 'approve' | 'reject') => a.run(async () => { await apiRequest(`/admin/instructor-applications/${app.id}/${what}`, {auth: true, method: 'POST', body: note.trim() ? {note: note.trim()} : {}}); onDone(); });
  return <>
    <label>Note to the applicant (optional, they receive it by email)<input value={note} onChange={e => setNote(e.target.value)} maxLength={500} /></label>
    <p>
      <button className="primary" disabled={a.busy} onClick={() => decide('approve')}>Approve and make an instructor</button>{' '}
      <button disabled={a.busy} onClick={() => decide('reject')}>Reject</button>
    </p>
    {a.error && <p role="alert">{a.error}</p>}
  </>;
}

/** Admin: the people who asked to teach. Approving makes them an instructor; they log in again to see it. */
export function InstructorApplications() {
  const allowed = useSession()?.user.role === 'admin';
  const [status, setStatus] = useState('pending');
  const q = usePagedApi<Reviewed>(allowed ? `/admin/instructor-applications?status=${status}&limit=20` : null);
  return <AccountFrame area="admin" title="Instructor applications">
    <label>Show<CustomSelect value={status} onValueChange={value => setStatus(value)}><option value="pending">Waiting for review</option><option value="approved">Approved</option><option value="rejected">Rejected</option></CustomSelect></label>
    {!q.data ? <ApiState {...q} /> : <>
      {q.items.map(x => <section key={x.id} className={s.progressCard}>
        <h3>{x.applicant.fullName}</h3>
        <p>{x.applicant.email} · applied {day(x.createdAt)}{x.status !== 'pending' && x.decidedAt ? ` · ${words(x.status)} ${day(x.decidedAt)}${x.decidedByName ? ` by ${x.decidedByName}` : ''}` : ''}</p>
        <p><b>{x.headline}</b></p>
        <p>Wants to teach: {x.topics}</p>
        <p style={{whiteSpace: 'pre-wrap'}}>{x.bio}</p>
        {webLink(x.website) && <p><a href={webLink(x.website) as string} target="_blank" rel="noopener noreferrer">{x.website}</a></p>}
        {x.decisionNote && <p>Note: {x.decisionNote}</p>}
        {x.status === 'pending' && <Decision app={x} onDone={q.reload} />}
      </section>)}
      {!q.items.length && <p>{status === 'pending' ? 'No applications are waiting.' : 'Nothing here yet.'}</p>}
      <MoreResults {...q} />
    </>}
  </AccountFrame>;
}
