'use client';
import {words} from '@/lib/format';
import {useEffect, useState} from 'react';
import {useApi} from '@/lib/use-api';
import {apiRequest, getSession} from '@/lib/session';
import {useAction} from '@/lib/use-action';
import {formatMoney} from '@/lib/courses';
import type {AdminCourseRow, AssessmentBuilder, CurriculumAuthoring, LessonAuthoring, LessonResourcePage, Money, Playback, PublishChecklist, QuizBuilder} from '@/lib/api-contract';
import {ApiState} from './AccountFrame';
import {VideoPlayer} from './VideoPlayer';
import s from './Workspace.module.css';

type Detail = AdminCourseRow & {
  summary: string | null; about: string | null; level: string | null; category: {name: string} | null;
  lessonCount: number; moduleCount: number; durationMin: number; reviewNote: string | null; checklist: PublishChecklist; price: Money | null;
};

/** Everything a learner would get, plus the decision. */
export function CourseReview({course, reload}: {course: Detail; reload: () => void}) {
  const curriculum = useApi<CurriculumAuthoring>(`/instructor/courses/${course.id}/curriculum`);
  const [open, setOpen] = useState('');
  const facts = [
    ['Instructor', course.instructor.fullName],
    ['Status', course.status.replaceAll('_', ' ')],
    ['Category', course.category?.name ?? 'Not chosen'],
    ['Level', course.level ?? 'Not chosen'],
    ['Price', course.price ? (course.price.amountMinor ? formatMoney(course.price) : 'Free') : 'Not set'],
    ['Contents', `${course.moduleCount} ${course.moduleCount === 1 ? 'section' : 'sections'}, ${course.lessonCount} ${course.lessonCount === 1 ? 'lesson' : 'lessons'}, ${course.durationMin} min`],
    ['Learners', String(course.enrollmentCount)],
  ];
  return (
    <>
      <section className={s.panel}>
        <h2>About this course</h2>
        <dl className={s.facts}>
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {course.summary && <p>{course.summary}</p>}
        {course.about && <p style={{whiteSpace: 'pre-wrap'}}>{course.about}</p>}
        <ul className={s.lessonList}>
          {course.checklist.items.map(item => <li key={item.key}>{item.ok ? '✓' : '✗'} {item.label}</li>)}
        </ul>
      </section>
      <section className={s.panel}>
        <h2>Lessons</h2>
        {!curriculum.data ? <ApiState {...curriculum} /> : curriculum.data.modules.map((m, i) => (
          <div key={m.id}>
            <h3>{i + 1}. {m.title}</h3>
            <ul className={s.lessonList}>
              {!m.lessons.length && <li>This section has no lessons.</li>}
              {m.lessons.map(l => (
                <li key={l.id}>
                  <button className={s.btnCompact} aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? '' : l.id)}>
                    {open === l.id ? 'Close' : 'Open'}
                  </button>{' '}
                  <strong>{l.title}</strong> · {words(l.type)}{l.isPublished ? '' : ' · hidden from learners'}{l.isPreview ? ' · free preview' : ''}
                  {open === l.id && <ReviewLesson lesson={l} />}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <Decision course={course} reload={reload} />
    </>
  );
}

function ReviewLesson({lesson}: {lesson: LessonAuthoring}) {
  const detail = useApi<LessonAuthoring>(lesson.type === 'document' ? `/instructor/lessons/${lesson.id}` : null);
  const resources = useApi<LessonResourcePage>(`/lessons/${lesson.id}/resources`);
  return (
    <div>
      {lesson.boardNotes.map((note, i) => <p key={i}>{note}</p>)}
      {lesson.type === 'video' && (lesson.video ? <ReviewVideo id={lesson.id} /> : <p>No video uploaded.</p>)}
      {lesson.type === 'document' && (!detail.data ? <ApiState {...detail} />
        : detail.data.document?.downloadUrl
          ? <p><a className={s.btnLink} href={detail.data.document.downloadUrl} target="_blank" rel="noopener noreferrer">Open {detail.data.document.fileName}</a></p>
          : <p>No document uploaded.</p>)}
      {lesson.quizId && <ReviewQuiz id={lesson.quizId} />}
      {lesson.assessmentId && <ReviewAssignment id={lesson.assessmentId} />}
      {!!resources.data?.data.length && <ul>{resources.data.data.map(f => <li key={f.id}><a href={f.downloadUrl} target="_blank" rel="noopener noreferrer">{f.title} ({f.fileName})</a></li>)}</ul>}
    </div>
  );
}

function ReviewVideo({id}: {id: string}) {
  const [src, setSrc] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let gone = false;
    (async () => {
      await apiRequest('/me', {auth: true}); // refreshes the session before its token goes to the playback bridge
      const res = await fetch(`/api/lessons/${encodeURIComponent(id)}/playback`, {headers: {Authorization: `Bearer ${getSession()?.accessToken}`}});
      const body = await res.json() as Playback & {message?: string};
      if (!res.ok) throw new Error(body.message || 'Playback is unavailable.');
      if (!gone) setSrc(body.hlsUrl);
    })().catch(e => { if (!gone) setError(e instanceof Error ? e.message : 'Playback is unavailable.'); });
    return () => { gone = true; };
  }, [id]);
  if (error) return <p role="alert">{error}</p>;
  if (!src) return <p role="status">Loading video…</p>;
  const ignore = () => {};
  return <VideoPlayer src={src} startAt={0} onPosition={ignore} onJump={ignore} onEnded={ignore} onFail={() => setError('This video stopped loading. Close the lesson and open it again.')} />;
}

function ReviewQuiz({id}: {id: string}) {
  const q = useApi<QuizBuilder>(`/instructor/quizzes/${id}`);
  if (!q.data) return <ApiState {...q} />;
  return (
    <>
      <p>Pass mark {q.data.passMarkPct}% · {q.data.questionCount} questions</p>
      <ol>
        {q.data.questions.map(question => (
          <li key={question.id}>
            {question.prompt}
            <ul>
              {question.options.map((option, i) => <li key={i}>{option.text}{option.isCorrect ? ' (correct)' : ''}</li>)}
              {question.type === 'true_false' && <li>Correct answer: {question.correctBoolean ? 'True' : 'False'}</li>}
              {question.type === 'short_answer' && <li>Accepted: {question.acceptedAnswers.join(', ') || 'graded by the instructor'}</li>}
            </ul>
          </li>
        ))}
      </ol>
    </>
  );
}

function ReviewAssignment({id}: {id: string}) {
  const q = useApi<AssessmentBuilder>(`/instructor/assessments/${id}`);
  if (!q.data) return <ApiState {...q} />;
  return (
    <>
      <p style={{whiteSpace: 'pre-wrap'}}>{q.data.brief || 'No instructions written yet.'}</p>
      <p>Marked out of {q.data.maxScore}</p>
    </>
  );
}

function Decision({course, reload}: {course: Detail; reload: () => void}) {
  const {busy, message, run} = useAction(reload);
  const [note, setNote] = useState('');
  const base = `/admin/courses/${course.id}`;
  return (
    <section className={s.panel}>
      <h2>Decision</h2>
      {course.status === 'in_review' ? (
        <>
          <p>Approving makes the course public. To send it back, say what has to change.</p>
          <button className="primary" disabled={busy} onClick={() => run(() => apiRequest(`${base}/approve`, {auth: true, method: 'POST'}), 'Approved and published.')}>Approve and publish</button>
          <form className="support-form" onSubmit={e => { e.preventDefault(); run(() => apiRequest(`${base}/request-changes`, {auth: true, method: 'POST', body: {comment: note.trim()}}), 'Sent back to the instructor.'); }}>
            <label>Changes needed<textarea required maxLength={2000} value={note} onChange={e => setNote(e.target.value)} /></label>
            <button className={s.btnLink} style={{justifySelf: 'start'}} disabled={busy || !note.trim()}>Request changes</button>
          </form>
        </>
      ) : course.status === 'published' ? (
        <>
          <p>Unpublishing takes the course out of the catalogue. It can be submitted for review again.</p>
          <button className={s.btnLink} disabled={busy} onClick={() => {
            const reason = window.prompt('Why is this course being unpublished? The instructor will see this.');
            if (reason !== null) run(() => apiRequest(`${base}/unpublish`, {auth: true, method: 'POST', body: {reason: reason.trim().slice(0, 500)}}), 'Unpublished.');
          }}>Unpublish course</button>
        </>
      ) : <p>Nothing to decide while the course is {course.status.replaceAll('_', ' ')}.</p>}
      {course.reviewNote && <p>Last note to the instructor: {course.reviewNote}</p>}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
