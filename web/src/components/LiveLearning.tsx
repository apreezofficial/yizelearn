'use client';
import Link from 'next/link';
import { useApi } from '@/lib/use-api';
import type { Enrollment, CertificationProgress } from '@/lib/api-contract';
import type { ApiCurriculum } from '@/lib/api';
import { AccountFrame, ApiState } from './AccountFrame';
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
