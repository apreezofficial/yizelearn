'use client';
import {GoBack, GoRight} from '@/components/Glyph';
import {words} from '@/lib/format';
import {useCallback, useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useApi} from '@/lib/use-api';
import {apiRequest, getSession} from '@/lib/session';
import type {CompleteResult, Lesson, LessonResourcePage, Playback} from '@/lib/api-contract';
import {AccountFrame, ApiState} from './AccountFrame';
import {VideoPlayer} from './VideoPlayer';
import {CourseAiAssistant} from './CourseAiAssistant';
import s from './VideoPlayer.module.css';
import ws from './Workspace.module.css';

/** Set when one lesson rolls into the next, so the next video starts by itself. */
let rollOn = false;

export function LessonPlayer({id, preview = false}: {id: string; preview?: boolean}) {
  const router = useRouter();
  const q = useApi<Lesson>(preview ? null : `/lessons/${encodeURIComponent(id)}`);
  const resources = useApi<LessonResourcePage>(!preview && q.data?.hasResources ? `/lessons/${encodeURIComponent(id)}/resources` : null);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [startAt, setStartAt] = useState(0);
  const [videoError, setVideoError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState<CompleteResult | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [autoPlay] = useState(() => rollOn);
  const beat = useRef({at: 0, position: 0});
  const isVideo = preview || q.data?.type === 'video';

  /** Also sets the short-lived cookie the video requests are checked with. */
  const fetchPlayback = useCallback(async (): Promise<Playback> => {
    // Refresh the session through the shared client before forwarding its bearer token to the playback cookie bridge.
    if (!preview) await apiRequest('/me', {auth: true});
    const token = getSession()?.accessToken;
    const res = await fetch(`/api/lessons/${encodeURIComponent(id)}/playback`, {headers: token ? {Authorization: `Bearer ${token}`} : {}});
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || 'Playback is unavailable.');
    return body as Playback;
  }, [id, preview]);

  const load = useCallback((from?: number) => {
    fetchPlayback().then(
      next => { setStartAt(from ?? next.resumePositionSec); setPlayback(next); setVideoError(''); },
      e => setVideoError(e instanceof Error ? e.message : 'Unable to start playback.'),
    );
  }, [fetchPlayback]);

  useEffect(() => { rollOn = false; if (isVideo) load(); }, [isVideo, load]);

  // Access to the video lasts 30 minutes (10 for previews). Renew it while the page is open, and after the device wakes.
  useEffect(() => {
    if (!playback) return;
    const renew = () => { fetchPlayback().catch(() => {}); };
    const wake = () => { if (document.visibilityState === 'visible') renew(); };
    const timer = setInterval(renew, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', wake);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', wake); };
  }, [playback, fetchPlayback]);

  const nextId = completed?.nextLessonId ?? q.data?.nextLessonId;
  const goNext = useCallback(() => { setCountdown(null); if (nextId) { rollOn = true; router.push(`/dashboard/lessons/${nextId}`); } }, [nextId, router]);
  useEffect(() => {
    if (countdown === null) return;
    const timer = setTimeout(() => (countdown > 0 ? setCountdown(countdown - 1) : goNext()), 1000);
    return () => clearTimeout(timer);
  }, [countdown, goNext]);

  function jumped(el: HTMLVideoElement) { beat.current = {at: Date.now(), position: el.currentTime}; }
  async function watched(el: HTMLVideoElement, ended = false) {
    if (preview || (!ended && (el.paused || el.seeking))) return;
    const now = Date.now();
    if (!ended && now - beat.current.at < 15000) return;
    const played = Math.max(0, Math.floor(Math.min((now - beat.current.at) / 1000, el.currentTime - beat.current.position, 120)));
    beat.current = {at: now, position: el.currentTime};
    try {
      await apiRequest(`/lessons/${id}/progress`, {auth: true, method: 'PUT', body: {positionSec: Math.floor(el.currentTime), playedSecDelta: played}});
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Progress could not be saved.');
    }
  }
  async function complete() {
    setBusy(true);
    setError('');
    try {
      setCompleted(await apiRequest<CompleteResult>(`/lessons/${id}/complete`, {auth: true, method: 'POST'}));
      q.reload();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to complete lesson.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const screen = playback && !videoError
    ? <VideoPlayer src={playback.hlsUrl} startAt={startAt} autoPlay={autoPlay} onPosition={watched} onJump={jumped}
        onEnded={async el => {
          if (preview) return;
          await watched(el, true); // the last few seconds count too
          // watching to the end completes the lesson; if too much was skipped, stay here and say why
          if (q.data?.state !== 'completed' && !(await complete())) return;
          if (nextId) setCountdown(5);
        }}
        onFail={at => { setStartAt(at); setVideoError('This video stopped loading. Check your connection and reload it.'); }} />
    : <div className={s.stage}>
        {videoError
          ? <div role="alert"><p>{videoError}</p><button className="primary" onClick={() => { const at = startAt || undefined; setVideoError(''); setPlayback(null); load(at); }}>Reload video</button></div>
          : <p role="status">Loading video…</p>}
      </div>;

  if (preview) return <main className="contact"><div style={{marginBottom: 16}}><Link className={ws.backBtn} href="/courses"><GoBack />Back to courses</Link></div><h1>Course preview</h1>{screen}</main>;

  const lesson = q.data;
  return (
    <AccountFrame title="Lesson">
      {!lesson ? <ApiState {...q} /> : (
        <div className={s.watch}>
          <div>
            {isVideo && screen}
            {countdown !== null && (
              <div className={s.upNext} role="status">
                <span>Next lesson in {countdown}…</span>
                <button className="primary" onClick={goNext}>Play now</button>
                <button onClick={() => setCountdown(null)}>Cancel</button>
              </div>
            )}
            <h2 className={s.title}>{lesson.title}</h2>
            <p className={s.meta}>{lesson.module.title} · Lesson {lesson.position} of {lesson.of}</p>
            <div className="account-nav" style={{display: 'flex', flexWrap: 'wrap', gap: 12}}>
              {lesson.type !== 'quiz' && lesson.type !== 'assignment' && <button className="primary" disabled={busy || lesson.state === 'completed'} onClick={complete}>{lesson.state === 'completed' ? 'Completed' : 'Mark lesson complete'}</button>}
              {nextId && <Link className={ws.btnLink} href={`/dashboard/lessons/${nextId}`}>Next lesson<GoRight /></Link>}
            </div>
            {completed && <p role="status">Progress saved: {completed.courseProgressPct}%</p>}
            {error && <p role="alert">{error}</p>}
            {lesson.document?.downloadUrl && <p><a className={ws.btnLink} href={lesson.document.downloadUrl} target="_blank" rel="noopener noreferrer">Open {lesson.document.fileName}</a></p>}
            {lesson.boardNotes.map((note, i) => <p key={i}>{note}</p>)}
            {resources.data && <><h3>Resources</h3><ul>{resources.data.data.map(file => <li key={file.id}><a href={file.downloadUrl} target="_blank" rel="noopener noreferrer">{file.title} ({file.fileName})</a></li>)}</ul></>}
            {resources.error && <ApiState {...resources} />}
            {lesson.quizId && <p>This lesson includes an assessment. <Link className={ws.btnCompact} href={`/dashboard/quizzes/${lesson.quizId}`}>Open quiz<GoRight /></Link></p>}
            {lesson.assignmentId && <p>This lesson includes an assignment. <Link className={ws.btnCompact} href={`/dashboard/assignments/${lesson.assignmentId}`}>Open assignment<GoRight /></Link></p>}
          </div>
          <nav aria-label="Lessons in this section">
            <ol className={s.lessons}>
              {lesson.siblings.map(other => {
                const label = <>{other.state === 'completed' ? '✓ ' : ''}{other.position}. {other.title}<small>{other.locked ? 'Locked' : other.durationMin ? `${other.durationMin} min` : words(other.type)}</small></>;
                return (
                  <li key={other.id}>
                    {other.id === lesson.id ? <span className={s.playing} aria-current="page">{label}</span>
                      : other.locked ? <span className={s.locked}>{label}</span>
                      : <Link href={`/dashboard/lessons/${other.id}`}>{label}</Link>}
                  </li>
                );
              })}
            </ol>
          </nav>
          {!preview && <CourseAiAssistant courseId={lesson.courseId} courseTitle="this course" defaultTopic={lesson.title} />}
        </div>
      )}
    </AccountFrame>
  );
}
