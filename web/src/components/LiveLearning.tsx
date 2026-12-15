'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useApi } from '@/lib/use-api';
import { apiRequest } from '@/lib/session';
import type {
  Enrollment,
  Lesson,
  CompleteResult,
  LessonResourcePage,
  CertificationProgress,
} from '@/lib/api-contract';
import type { ApiCurriculum } from '@/lib/api';
import { AccountFrame, ApiState } from './AccountFrame';
import { VideoPlayer } from './VideoPlayer';
import s from './DashboardPage.module.css';
import ws from './Workspace.module.css';

export function EnrollmentCourse({ id }: { id: string }) {
  const q = useApi<Enrollment>(`/me/enrollments/${encodeURIComponent(id)}`);
  const certification = useApi<CertificationProgress>(
    q.data ? `/me/enrollments/${id}/certification` : null,
  );
  const curriculum = useApi<ApiCurriculum>(
    q.data ? `/courses/${q.data.course.id}/curriculum` : null,
  );
  return (
    <AccountFrame title={q.data?.course.title ?? 'Your course'}>
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <p>
            {q.data.progressPct}% complete · {q.data.completedLessons} of{' '}
            {q.data.totalLessons} lessons
          </p>
          <progress value={q.data.progressPct} max="100" />
          {!curriculum.data ? (
            <ApiState {...curriculum} />
          ) : (
            curriculum.data.modules.map(module => (
              <section className={s.progressCard} key={module.id}>
                <h2>{module.title}</h2>
                <ul>
                  {module.lessons.map(lesson => (
                    <li key={lesson.id}>
                      {lesson.locked ? (
                        <span>{lesson.title} · Locked</span>
                      ) : (
                        <Link
                          className={ws.btnLink}
                          href={`/dashboard/lessons/${lesson.id}`}
                        >
                          {lesson.title} →
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
          {certification.data && (
            <section className={s.progressCard}>
              <h2>Certificate requirements</h2>
              {certification.data.steps.map(step => (
                <p key={step.key}>
                  {step.key.replaceAll('_', ' ')}: {step.status} {step.detail}
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </AccountFrame>
  );
}

export function LessonPlayer({
  id,
  preview = false,
}: {
  id: string;
  preview?: boolean;
}) {
  const q = useApi<Lesson>(preview ? null : `/lessons/${encodeURIComponent(id)}`);
  const resources = useApi<LessonResourcePage>(
    !preview && q.data?.hasResources
      ? `/lessons/${encodeURIComponent(id)}/resources`
      : null,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState<CompleteResult | null>(null);
  const beat = useRef({ at: 0, position: 0 });

  async function progress(el: HTMLVideoElement) {
    if (preview || el.paused || el.seeking) return;
    const now = Date.now();
    if (now - beat.current.at < 15000) return;
    const played = Math.max(
      0,
      Math.floor(
        Math.min(
          (now - beat.current.at) / 1000,
          el.currentTime - beat.current.position,
          120,
        ),
      ),
    );
    beat.current = { at: now, position: el.currentTime };
    try {
      await apiRequest(`/lessons/${id}/progress`, {
        auth: true,
        method: 'PUT',
        body: { positionSec: Math.floor(el.currentTime), playedSecDelta: played },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Progress could not be saved.');
    }
  }

  async function complete() {
    setBusy(true);
    setError('');
    try {
      const result = await apiRequest<CompleteResult>(`/lessons/${id}/complete`, {
        auth: true,
        method: 'POST',
      });
      setCompleted(result);
      q.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to complete lesson.');
    } finally {
      setBusy(false);
    }
  }

  if (preview) {
    return (
      <main className="contact">
        <div style={{ marginBottom: 16 }}>
          <Link className={ws.backBtn} href="/courses">
            ← Back to courses
          </Link>
        </div>
        <h1>Course preview</h1>
        <VideoPlayer key={id} lessonId={id} preview autoLoad />
      </main>
    );
  }

  const body = (
    <>
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <h2>{q.data.title}</h2>
          <p>{q.data.module.title}</p>
          {q.data.type === 'video' && (
            <VideoPlayer
              key={id}
              lessonId={id}
              title={q.data.title}
              autoLoad
              onTimeUpdate={progress}
              onSeeking={el => {
                beat.current = { at: Date.now(), position: el.currentTime };
              }}
              onSeeked={el => {
                beat.current = { at: Date.now(), position: el.currentTime };
              }}
            />
          )}
          {q.data.boardNotes.map((note, i) => (
            <p key={i}>{note}</p>
          ))}
          {resources.data && (
            <>
              <h3>Resources</h3>
              <ul>
                {resources.data.data.map(file => (
                  <li key={file.id}>
                    <a
                      href={file.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {file.title} ({file.fileName})
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          {resources.error && <ApiState {...resources} />}
          {q.data.quizId && (
            <p>
              This lesson includes an assessment.{' '}
              <Link
                className={ws.btnLink}
                href={`/dashboard/quizzes/${q.data.quizId}`}
              >
                Open quiz →
              </Link>
            </p>
          )}
          {q.data.assignmentId && (
            <p>
              This lesson includes an assignment.{' '}
              <Link
                className={ws.btnLink}
                href={`/dashboard/assignments/${q.data.assignmentId}`}
              >
                Open assignment →
              </Link>
            </p>
          )}
          <div className="account-nav" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 20 }}>
            <button
              className="primary"
              disabled={busy || q.data.state === 'completed'}
              onClick={complete}
            >
              {q.data.state === 'completed' ? 'Completed' : 'Mark lesson complete'}
            </button>
            {(completed?.nextLessonId ?? q.data.nextLessonId) && (
              <Link
                className={ws.btnLink}
                href={`/dashboard/lessons/${completed?.nextLessonId ?? q.data.nextLessonId}`}
              >
                Next lesson →
              </Link>
            )}
          </div>
          {completed && (
            <p role="status">Progress saved: {completed.courseProgressPct}%</p>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );

  return <AccountFrame title="Lesson">{body}</AccountFrame>;
}
