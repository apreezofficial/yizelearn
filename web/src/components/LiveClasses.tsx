'use client';
import {AddGlyph, GoRight} from '@/components/Glyph';
import {formatDateTime, words} from '@/lib/format';
import {CustomSelect} from './CustomSelect';
import {CustomDateTimeSelect} from './DateTimeSelect';
import Link from 'next/link';
import {useState} from 'react';
import {ApiProblem, apiRequest, useSession} from '@/lib/session';
import {useApi, usePagedApi} from '@/lib/use-api';
import type {Enrollment, EmbedInfo, JoinInfo} from '@/lib/api-contract';
import {AccountFrame, ApiState, MoreResults} from './AccountFrame';
import {SlideDrawer} from './SlideDrawer';
import ZegoRoom from './ZegoRoom';
import Image from 'next/image';
import {scene} from '@/lib/characters';
import s from './DashboardPage.module.css';
import ws from './Workspace.module.css';

type LiveSession = {id: string; courseId: string | null; title: string; provider: 'zoom' | 'bbb' | 'zego'; status: 'scheduled' | 'live' | 'ended' | 'cancelled'; startsAt: string; durationMin: number; capacity: number; bookedCount: number; seatsLeft: number; instructor: {fullName: string}; myBooking: {id: string; status: string} | null};
type Booking = {id: string; status: string; waitlistPosition: number | null; canCancel: boolean; session: LiveSession};
type Attendee = {learner: {id: string; fullName: string}; bookingStatus: string; attendedPct: number | null};

const when = (iso: string) => formatDateTime(iso);
const over = (session: LiveSession) => session.status === 'ended' || session.status === 'cancelled';
const explain = (e: unknown) => {
  if (e instanceof ApiProblem && e.code === 'conflict') return 'You already have a class at that time.';
  if (e instanceof ApiProblem && Object.keys(e.fields).length) return Object.values(e.fields).join(' ');
  return e instanceof Error ? e.message : 'Something went wrong. Please try again.';
};

/** A button press that talks to the API: one at a time, with the reason when it fails. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(work: () => Promise<unknown>) {
    setBusy(true); setError('');
    try { await work(); } catch (e) { setError(explain(e)); } finally { setBusy(false); }
  }
  return {busy, error, run};
}

/**
 * The way into a class. Each link from the API works once, for a minute, so it is asked for on the click.
 * Zego runs inside the page on its own screen (the class link is asked for once, here, and used at once). Our BigBlueButton server runs
 * inside the page in a frame; Zoom refuses to be framed, so it opens in a new tab.
 */
function JoinClass({path, session, label}: {path: string; session: LiveSession; label: string}) {
  const [room, setRoom] = useState('');
  const [zego, setZego] = useState<EmbedInfo | null>(null);
  const a = useAction();
  const link = async () => (await apiRequest<JoinInfo>(path, {auth: true, method: 'POST'})).joinUrl;
  const here = () => a.run(async () => setRoom(await link()));
  const inPage = () => a.run(async () => {
    const {embedUrl} = await apiRequest<JoinInfo>(path, {auth: true, method: 'POST'});
    if (!embedUrl) throw new Error('The class could not be opened. Please try again.');
    const u = new URL(embedUrl); // the API's own link: asked through our same-origin proxy, once (it works once)
    setZego(await apiRequest<EmbedInfo>(`${u.pathname.replace(/^\/v1/, '')}${u.search}`));
  });
  const newTab = () => {
    const tab = window.open('', '_blank'); // opened during the click, or the browser blocks it
    a.run(async () => {
      try {
        const url = await link();
        if (tab) { tab.opener = null; tab.location.href = url; } else window.location.assign(url);
      } catch (e) { tab?.close(); throw e; }
    });
  };
  return <>
    {room && <>
      <iframe key={room} src={room} title={session.title} allow="camera; microphone; display-capture; fullscreen; autoplay" style={{width: '100%', height: '75vh', border: 0, borderRadius: 12}} />
      <p><button onClick={() => setRoom('')}>Close the class window</button></p>
    </>}
    {zego && <>
      <ZegoRoom info={zego} />
      <p><button onClick={() => setZego(null)}>Close the class window</button></p>
    </>}
    {session.provider === 'zego'
      ? !zego && <p><button className="primary" disabled={a.busy} onClick={inPage}>{a.busy ? 'Opening…' : label}</button></p>
      : session.provider === 'bbb'
      ? <p>{!room && <button className="primary" disabled={a.busy} onClick={here}>{a.busy ? 'Opening…' : label}</button>} <button disabled={a.busy} onClick={newTab}>Open in a new tab</button></p>
      : <p><button className="primary" disabled={a.busy} onClick={newTab}>{a.busy ? 'Opening…' : label}</button></p>}
    {a.error && <p role="alert">{a.error}</p>}
  </>;
}

function CourseClasses({courseId, title, onBooked}: {courseId: string; title: string; onBooked: () => void}) {
  const q = usePagedApi<LiveSession>(`/courses/${courseId}/live-sessions?window=all&limit=20`);
  const a = useAction();
  if (!q.data) return q.error ? <p role="alert">{title}: {q.error}</p> : null;
  const open = q.items.filter(x => !over(x) && (!x.myBooking || x.myBooking.status === 'cancelled'));
  if (!open.length) return null;
  const book = (x: LiveSession) => a.run(async () => {
    await apiRequest(`/live-sessions/${x.id}/${x.seatsLeft > 0 ? 'bookings' : 'waitlist'}`, {auth: true, method: 'POST', body: x.seatsLeft > 0 ? {} : undefined, idempotent: true});
    onBooked();
  });
  return <section className={s.progressCard}>
    <h3>{title}</h3>
    {open.map(x => <div key={x.id} className={s.row}>
      <span><strong>{x.title}</strong><small>{when(x.startsAt)} · {x.durationMin} min · {x.seatsLeft > 0 ? `${x.seatsLeft} seats left` : 'Full'}</small></span>
      <button className="primary" disabled={a.busy} onClick={() => book(x)}>{x.seatsLeft > 0 ? 'Book' : 'Join waiting list'}</button>
    </div>)}
    {a.error && <p role="alert">{a.error}</p>}
  </section>;
}

export function LearnerLive() {
  const isLearner = useSession()?.user.role === 'learner';
  const bookings = usePagedApi<Booking>(isLearner ? '/me/bookings?upcoming=true&status=booked,waitlisted,attended&limit=20' : null);
  const enrollments = usePagedApi<Enrollment>(isLearner ? '/me/enrollments?limit=20' : null);
  const [version, setVersion] = useState(0);
  const a = useAction();
  const changed = () => { bookings.reload(); setVersion(v => v + 1); };
  const cancel = (id: string) => a.run(async () => { await apiRequest(`/me/bookings/${id}`, {auth: true, method: 'DELETE'}); changed(); });
  return <AccountFrame title="Live classes">
    <h2>Your booked classes</h2>
    {!bookings.data ? <ApiState {...bookings} /> : <>
      {bookings.items.map(b => <section key={b.id} className={s.progressCard}>
        <h3>{b.session.title}</h3>
        <p>{when(b.session.startsAt)} · {b.session.instructor.fullName} · {b.status === 'waitlisted' ? `Waiting list, place ${b.waitlistPosition}` : b.session.status === 'live' ? 'Happening now' : b.status}</p>
        {(b.status === 'booked' || b.status === 'attended') && !over(b.session) && <JoinClass path={`/me/bookings/${b.id}/join`} session={b.session} label="Join class" />}
        {b.canCancel && <button disabled={a.busy} onClick={() => cancel(b.id)}>Cancel booking</button>}
      </section>)}
      {!bookings.items.length && <div className={s.emptyScene}><Image src={scene('learner-live-class')} alt="" width={300} height={245} /><p>You have not booked a class yet.</p></div>}
      <MoreResults {...bookings} />
    </>}
    {a.error && <p role="alert">{a.error}</p>}
    <h2>Classes you can book</h2>
    {!enrollments.data ? <ApiState {...enrollments} /> : <>
      {enrollments.items.map(e => <CourseClasses key={`${e.id}-${version}`} courseId={e.course.id} title={e.course.title} onBooked={changed} />)}
      <p>{enrollments.items.length ? 'New classes from your courses appear here.' : <>Enroll in a course to see its live classes. <Link className={ws.btnCompact} href="/courses">Find a course<GoRight /></Link></>}</p>
      <MoreResults {...enrollments} />
    </>}
  </AccountFrame>;
}

function Schedule({courses, onDone}: {courses: {id: string; title: string}[]; onDone: () => void}) {
  const a = useAction();
  const [done, setDone] = useState('');
  return <form className="support-form" onSubmit={e => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setDone('');
    a.run(async () => {
      await apiRequest('/instructor/live-sessions', {auth: true, method: 'POST', idempotent: true, body: {
        title: String(f.get('title')).trim(), courseId: String(f.get('courseId')), kind: String(f.get('kind')),
        startsAt: new Date(String(f.get('startsAt'))).toISOString(), durationMin: Number(f.get('durationMin')), capacity: Number(f.get('capacity')),
      }});
      form.reset(); setDone('Class scheduled.'); onDone();
    });
  }}>
    <h2>Schedule a class</h2>
    <label>Class title<input name="title" required minLength={3} maxLength={120} /></label>
    <label>Course<CustomSelect name="courseId" required defaultValue=""><option value="" disabled>Choose a course</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</CustomSelect></label>
    <label>Type<CustomSelect name="kind" defaultValue="general"><option value="general">Open class</option><option value="revision_class">Revision class (for courses that require one, 10 to 20 learners)</option></CustomSelect></label>
    <label>Starts<CustomDateTimeSelect name="startsAt" required aria-label="Class start date and time" /></label>
    <label>Length in minutes<input name="durationMin" type="number" required min={15} max={480} defaultValue={60} /></label>
    <label>Seats<input name="capacity" type="number" required min={1} max={200} defaultValue={20} /></label>
    <button className="primary" disabled={a.busy}>{a.busy ? 'Saving…' : 'Schedule class'}</button>
    {a.error && <p role="alert">{a.error}</p>}
    {done && <p role="status">{done}</p>}
  </form>;
}

function Attendance({id}: {id: string}) {
  const [show, setShow] = useState(false);
  const q = useApi<{data: Attendee[]}>(show ? `/instructor/live-sessions/${id}/attendees?limit=100` : null);
  return <>
    <button onClick={() => setShow(!show)}>{show ? 'Hide learners' : 'Show learners'}</button>
    {show && (!q.data ? <ApiState {...q} /> : q.data.data.length
      ? <ul>{q.data.data.map(x => <li key={x.learner.id}>{x.learner.fullName} · {words(x.bookingStatus)}{x.attendedPct !== null && ` · attended ${Math.round(x.attendedPct)}%`}</li>)}</ul>
      : <p>No learners have booked yet.</p>)}
  </>;
}

export function InstructorLive() {
  const allowed = useSession()?.user.role === 'instructor';
  const q = usePagedApi<LiveSession>(allowed ? '/instructor/live-sessions?limit=20' : null);
  const courses = usePagedApi<{id: string; title: string}>(allowed ? '/instructor/courses?limit=50' : null);
  const [scheduling, setScheduling] = useState(false);
  const a = useAction();
  const change = (id: string, what: 'end' | 'cancel') => a.run(async () => { await apiRequest(`/instructor/live-sessions/${id}/${what}`, {auth: true, method: 'POST', body: what === 'cancel' ? {} : undefined}); q.reload(); });
  return <AccountFrame area="instructor" title="Live classes">
    <div className={ws.sectionHead}>
      <h2>Your classes</h2>
      <button type="button" className="primary" onClick={() => setScheduling(true)}>
        <AddGlyph />Schedule class
      </button>
    </div>
    <SlideDrawer
      open={scheduling}
      title="Schedule a class"
      subtitle="Pick a course, date, time, and seat limit."
      onClose={() => setScheduling(false)}
    >
      <Schedule
        courses={courses.items}
        onDone={() => {
          setScheduling(false);
          q.reload();
        }}
      />
    </SlideDrawer>
    {a.error && <p role="alert">{a.error}</p>}
    {!q.data ? <ApiState {...q} /> : <>
      {q.items.map(x => <section key={x.id} className={s.progressCard}>
        <h3>{x.title}</h3>
        <p>{when(x.startsAt)} · {x.durationMin} min · {x.status === 'live' ? 'Happening now' : words(x.status)} · {x.bookedCount} of {x.capacity} booked</p>
        {!over(x) && <JoinClass path={`/instructor/live-sessions/${x.id}/join`} session={x} label={x.status === 'live' ? 'Return to class' : 'Start class'} />}
        {x.status === 'live' && <button disabled={a.busy} onClick={() => change(x.id, 'end')}>End class</button>}
        {x.status === 'scheduled' && <button disabled={a.busy} onClick={() => change(x.id, 'cancel')}>Cancel class</button>}{' '}
        <Attendance id={x.id} />
      </section>)}
      {!q.items.length && <p>No classes yet. Schedule your first one above.</p>}
      <MoreResults {...q} />
    </>}
  </AccountFrame>;
}
