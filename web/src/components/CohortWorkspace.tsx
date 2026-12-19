'use client';
import {GoBack} from '@/components/Glyph';
import {words} from '@/lib/format';
import {CustomSelect} from './CustomSelect';
import {CustomDateSelect} from './DateTimeSelect';
import Link from 'next/link';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApi, usePagedApi } from '@/lib/use-api';
import { apiRequest, useSession } from '@/lib/session';
import type {
  Cohort,
  CohortCourse,
  CohortLearnerRow,
  CourseCard,
  CsvImport,
} from '@/lib/api-contract';
import { AccountFrame, ApiState, MoreResults } from './AccountFrame';
import { UploadControl } from './InstructorStudio';
import s from './Workspace.module.css';

export function CohortWorkspace({
  area = 'manager',
  id,
}: {
  area?: 'manager' | 'admin';
  id?: string;
}) {
  const session = useSession();
  const pathname = usePathname();
  const allowed = session?.user.role === area;
  const root = area === 'manager' ? '/manager' : '/admin/cohorts';
  const liveId =
    pathname === root
      ? undefined
      : pathname?.startsWith(`${root}/`)
        ? decodeURIComponent(pathname.slice(root.length + 1).split('/')[0] ?? '') || undefined
        : id;
  return (
    <AccountFrame
      area={area}
      title={liveId ? 'Cohort workspace' : 'Institutional cohorts'}
    >
      {allowed &&
        (liveId ? (
          <CohortDetail key={liveId} id={liveId} root={root} />
        ) : (
          <CohortList root={root} />
        ))}
    </AccountFrame>
  );
}
function CohortList({ root }: { root: string }) {
  const q = usePagedApi<Cohort>('/admin/cohorts?limit=20');
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  return (
    <>
      <div className={s.sectionHead}>
        <div>
          <h2>Your learning cohorts</h2>
          <p>
            Manage the groups, courses and learning progress assigned to your
            institution.
          </p>
        </div>
        <button className="primary" style={{whiteSpace: 'nowrap'}} onClick={() => setCreate(!create)}>
          {create ? 'Close form' : 'Create cohort'}
        </button>
      </div>
      {create && (
        <form
          className="support-form"
          onSubmit={async e => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const startDate = String(f.get('start'));
            const endDate = String(f.get('end'));
            if (endDate < startDate) {
              setError('End date must be on or after the start date.');
              return;
            }
            setBusy(true);
            setError('');
            try {
              const result = await apiRequest<Cohort>('/admin/cohorts', {
                auth: true,
                idempotent: true,
                method: 'POST',
                body: {
                  name: String(f.get('name')).trim(),
                  startDate,
                  endDate,
                  completionGoalPct: Number(f.get('goal')),
                },
              });
              router.push(`${root}/${result.id}`);
            } catch (e) {
              setError(
                e instanceof Error ? e.message : 'Could not create cohort.',
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>Create a learning cohort</h2>
          <label>
            Cohort name
            <input name="name" required minLength={3} maxLength={80} />
          </label>
          <label>
            Start date
            <CustomDateSelect name="start" required aria-label="Cohort start date" />
          </label>
          <label>
            End date
            <CustomDateSelect name="end" required aria-label="Cohort end date" />
          </label>
          <label>
            Completion goal (%)
            <input name="goal" type="number" min="0" max="100" required />
          </label>
          <button disabled={busy}>Create cohort</button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <div className={s.cards}>
            {q.items.map(c => (
              <Link className={s.panel} href={`${root}/${c.id}`} key={c.id}>
                <h3>{c.name}</h3>
                <p>
                  {words(c.status)} · {c.learnerCount} learners · {c.courseCount}{' '}
                  courses
                </p>
                <p>
                  {c.completionPct}% complete · goal {c.completionGoalPct}%
                </p>
                <progress
                  value={c.completionPct}
                  max={100}
                  aria-label={`${c.name} average completion`}
                />
              </Link>
            ))}
          </div>
          {!q.items.length && <p>No cohorts have been assigned yet.</p>}
          <MoreResults {...q} />
        </>
      )}
    </>
  );
}
function CohortDetail({ id, root }: { id: string; root: string }) {
  const q = useApi<Cohort>(`/admin/cohorts/${id}`);
  const courses = usePagedApi<CohortCourse>(
    `/admin/cohorts/${id}/courses?limit=20`,
  );
  const learners = usePagedApi<CohortLearnerRow>(
    `/admin/cohorts/${id}/learners?limit=20`,
  );
  const available = usePagedApi<CourseCard>('/courses?limit=100', false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function mutate(path: string, body: unknown) {
    setBusy(true);
    setMessage('');
    try {
      await apiRequest(path, { auth: true, method: 'POST', body });
      q.reload();
      courses.reload();
      setMessage('Course assigned to cohort.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div style={{ marginBottom: 18 }}>
        <Link className={s.backBtn} href={root}><GoBack />All cohorts</Link>
      </div>
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <h2>{q.data.name}</h2>
          <p>
            {q.data.startDate} – {q.data.endDate} · {q.data.completionPct}%
            average progress
          </p>
          <section className={s.panel}>
            <h3>Courses and release schedule</h3>
            {!courses.data ? (
              <ApiState {...courses} />
            ) : (
              <>
                {courses.items.map(c => (
                  <div className={s.panel} key={c.course.id}>
                    <strong>{c.course.title}</strong>
                    <p>
                      {c.completionPct}% complete ·{' '}
                      {c.release.mode.replaceAll('_', ' ')}
                    </p>
                    <ReleaseEditor
                      cohortId={id}
                      courseId={c.course.id}
                      release={c.release}
                      reload={courses.reload}
                    />
                  </div>
                ))}
                <MoreResults {...courses} />
              </>
            )}
            <form
              className="support-form"
              onSubmit={e => {
                e.preventDefault();
                const courseId = String(
                  new FormData(e.currentTarget).get('course'),
                );
                mutate(`/admin/cohorts/${id}/courses`, {
                  courseId,
                  release: { mode: 'all_at_once' },
                });
              }}
            >
              <label>
                Assign a published course
                <CustomSelect name="course" required defaultValue="">
                  <option value="" disabled>
                    Choose a course
                  </option>
                  {available.items
                    .filter(c => !courses.items.some(x => x.course.id === c.id))
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                </CustomSelect>
              </label>
              {available.error && <ApiState {...available} />}
              <MoreResults {...available} />
              <button disabled={busy || !available.items.length}>
                Assign course
              </button>
            </form>
          </section>
          <section className={s.panel}>
            <h3>Learners</h3>
            {!learners.data ? (
              <ApiState {...learners} />
            ) : (
              <>
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Progress</th>
                        <th>Schedule</th>
                      </tr>
                    </thead>
                    <tbody>
                      {learners.items.map(l => (
                        <tr key={l.user.id}>
                          <td data-label="<tr>
                        <th>Name">{l.user.fullName}</td>
                          <td data-label="Progress">{l.progressPct}%</td>
                          <td data-label="Schedule">{words(l.scheduleStatus)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <MoreResults {...learners} />
              </>
            )}
            <CohortImport
              cohortId={id}
              reload={() => {
                q.reload();
                learners.reload();
              }}
            />
          </section>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </>
  );
}
function ReleaseEditor({
  cohortId,
  courseId,
  release,
  reload,
}: {
  cohortId: string;
  courseId: string;
  release: CohortCourse['release'];
  reload: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <form
      className="support-form"
      onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setMessage('');
        try {
          const mode = String(f.get('mode'));
          if (mode === 'one_module_a_week' && !f.get('start'))
            throw new Error(
              'Choose a start date for the weekly release schedule.',
            );
          await apiRequest(
            `/admin/cohorts/${cohortId}/courses/${courseId}/release`,
            {
              auth: true,
              method: 'PUT',
              body:
                mode === 'one_module_a_week'
                  ? { mode, startDate: f.get('start') }
                  : { mode },
            },
          );
          reload();
          setMessage('Release schedule saved.');
        } catch (e) {
          setMessage(
            e instanceof Error ? e.message : 'Could not save release schedule.',
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {release.mode === 'custom_dates' ? (
        <p>
          This course uses a custom module schedule. Editing individual module
          dates still requires the full scheduling editor.
        </p>
      ) : (
        <>
          <label>
            Release lessons
            <CustomSelect name="mode" defaultValue={release.mode}>
              <option value="all_at_once">All at once</option>
              <option value="one_module_a_week">One module each week</option>
            </CustomSelect>
          </label>
          <label>
            Weekly schedule start date
            <CustomDateSelect
              name="start"
              defaultValue={release.startDate ?? ''}
              aria-label="Weekly schedule start date"
            />
          </label>
          <button disabled={busy}>Save release schedule</button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </form>
  );
}
function CohortImport({
  cohortId,
  reload,
}: {
  cohortId: string;
  reload: () => void;
}) {
  const [id, setId] = useState('');
  const q = useApi<CsvImport>(id ? `/admin/imports/${id}` : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <>
      <UploadControl
        purpose="csv_import"
        resourceId={cohortId}
        onAttach={async uploadId => {
          const result = await apiRequest<CsvImport>('/admin/imports', {
            auth: true,
            idempotent: true,
            method: 'POST',
            body: { kind: 'cohort_learners', uploadId, cohortId },
          });
          setId(result.id);
        }}
      />
      {id && (
        <section>
          <h4>Review learner import</h4>
          {!q.data ? (
            <ApiState {...q} />
          ) : (
            <>
              <p>
                {q.data.status.replaceAll('_', ' ')} · {q.data.readyCount} ready
                · {q.data.needFixingCount} need fixing
              </p>
              {q.data.preview.map(r => (
                <p key={r.row}>
                  {r.name} · {r.email}
                </p>
              ))}
              {q.data.errors.map((e, i) => (
                <p key={i} role="status">
                  Row {e.row}: {e.message}
                </p>
              ))}
              <button disabled={busy} onClick={q.reload}>
                Refresh import status
              </button>
              <button
                className="primary"
                disabled={
                  busy ||
                  q.data.status !== 'ready' ||
                  q.data.needFixingCount > 0
                }
                onClick={async () => {
                  setBusy(true);
                  setMessage('');
                  try {
                    await apiRequest(`/admin/imports/${id}/commit`, {
                      auth: true,
                      idempotent: true,
                      method: 'POST',
                      body: { mode: 'all' },
                    });
                    q.reload();
                    reload();
                    setMessage(
                      'Import submitted. Refresh its status to confirm completion.',
                    );
                  } catch (e) {
                    setMessage(
                      e instanceof Error
                        ? e.message
                        : 'Could not submit import.',
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Confirm learner import
              </button>
            </>
          )}
          {message && <p role="status">{message}</p>}
        </section>
      )}
    </>
  );
}
