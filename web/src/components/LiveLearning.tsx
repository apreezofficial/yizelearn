'use client';
import {GoRight} from '@/components/Glyph';
import Link from 'next/link';
import { useApi } from '@/lib/use-api';
import type { Enrollment, CertificationProgress } from '@/lib/api-contract';
import type { ApiCurriculum } from '@/lib/api';
import { AccountFrame, ApiState } from './AccountFrame';
import { CourseAiAssistant } from './CourseAiAssistant';
import s from './DashboardPage.module.css';
import ws from './Workspace.module.css';

const STEP_LABEL: Record<string, string> = {
  learn: 'Finish every lesson',
  revision_class: 'Attend a live revision class',
  assessments: 'Pass the skill checks',
};

export function EnrollmentCourse({ id }: { id: string }) {
  const q = useApi<Enrollment>(`/me/enrollments/${encodeURIComponent(id)}`);
  const certification = useApi<CertificationProgress>(
    q.data ? `/me/enrollments/${id}/certification` : null,
  );
  const curriculum = useApi<ApiCurriculum>(
    q.data ? `/courses/${q.data.course.id}/curriculum` : null,
  );
  const lessonsDone = `${q.data?.completedLessons} of ${q.data?.totalLessons} done`;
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
                <ul className={ws.lessonList}>
                  {module.lessons.map(lesson => (
                    <li key={lesson.id}>
                      {lesson.locked ? (
                        <span>{lesson.title} · Locked</span>
                      ) : (
                        <Link
                          className={ws.btnLink}
                          href={`/dashboard/lessons/${lesson.id}`}
                        >
                          {lesson.title}<GoRight />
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
              <ul>
                {certification.data.steps
                  .filter(step => step.key !== 'certificate')
                  .map(step => (
                    <li key={step.key}>
                      {STEP_LABEL[step.key]}:{' '}
                      {step.status === 'done'
                        ? 'done'
                        : step.key === 'learn'
                          ? lessonsDone
                          : step.key === 'assessments'
                            ? step.detail
                            : 'not yet'}
                    </li>
                  ))}
              </ul>
              {q.data.certificate ? (
                <>
                  <p>Your certificate is ready.</p>
                  <p>
                    <Link className={ws.btnLink} href="/dashboard/certificates">
                      View certificate<GoRight />
                    </Link>
                  </p>
                </>
              ) : (
                <p>
                  {certification.data.steps.find(step => step.key === 'certificate')
                    ?.detail ??
                    (certification.data.steps.length > 2
                      ? 'Your instructor signs off your certificate once these are done.'
                      : 'Your certificate is issued automatically once this is done.')}
                </p>
              )}
            </section>
          )}
          <CourseAiAssistant
            courseId={q.data.course.id}
            courseTitle={q.data.course.title}
          />
        </>
      )}
    </AccountFrame>
  );
}
