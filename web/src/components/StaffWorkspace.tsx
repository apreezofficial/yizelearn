'use client';
import Link from 'next/link';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {apiRequest, useSession} from '@/lib/session';
import {useApi, usePagedApi} from '@/lib/use-api';
import type {
  AdminDashboard,
  InstructorDashboard,
  InstructorCourse,
} from '@/lib/api-contract';
import {
  staffSections,
  type StaffArea,
  type StaffSection,
} from '@/lib/staff-sections';
import {formatMoney} from '@/lib/courses';
import {AccountFrame, ApiState, MoreResults} from './AccountFrame';
import s from './Workspace.module.css';
type Row = Record<string, unknown>;
function at(row: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce(
      (value, key) =>
        value && typeof value === 'object' ? (value as Row)[key] : undefined,
      row,
    );
}
function labelFor(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return value.toLocaleString();
  if (typeof value === 'string')
    return /^\d{4}-\d\d-\d\dT/.test(value)
      ? new Date(value).toLocaleDateString()
      : value.replaceAll('_', ' ');
  if (typeof value === 'object') {
    const row = value as Row;
    if (typeof row.amountMinor === 'number' && typeof row.currency === 'string')
      return formatMoney({
        amountMinor: row.amountMinor,
        currency: row.currency,
      });
    for (const k of ['fullName', 'title', 'name', 'label', 'value'])
      if (row[k] !== undefined) return labelFor(row[k]);
  }
  return 'View details';
}
function Metrics({
  items,
}: {
  items: {label: string; value: unknown; detail: string}[];
}) {
  return (
    <div className={s.metricGrid}>
      {items.map(item => (
        <section className={s.metric} key={item.label}>
          <p>{item.label}</p>
          <strong>{labelFor(item.value)}</strong>
          <small>{item.detail}</small>
        </section>
      ))}
    </div>
  );
}
export function StaffWorkspace({
  area,
  segments = [],
}: {
  area: StaffArea;
  segments?: string[];
}) {
  const sectionKey =
    segments[0] === 'support' ? 'support/tickets' : segments[0];
  const id = segments[0] === 'support' ? segments[2] : segments[1];
  const config = sectionKey ? staffSections[area][sectionKey] : undefined;
  if (sectionKey && !config)
    return (
      <AccountFrame area={area} title="Page not found">
        <div className={s.empty}>
          <strong>This workspace page does not exist.</strong>
          <Link href={`/${area}`}>Back to overview →</Link>
        </div>
      </AccountFrame>
    );
  if (config && id) return <StaffDetail area={area} config={config} id={id} />;
  return config ? (
    <StaffList area={area} config={config} />
  ) : (
    <StaffOverview area={area} />
  );
}
function StaffOverview({area}: {area: StaffArea}) {
  const session = useSession();
  const allowed = session?.user.role === area;
  const [range, setRange] = useState('30d');
  const q = useApi<AdminDashboard | InstructorDashboard>(
    allowed
      ? `/${area}/dashboard${area === 'instructor' ? '?range=' + range : ''}`
      : null,
  );
  const admin =
    area === 'admin' ? (q.data as AdminDashboard | undefined) : undefined;
  const instructor =
    area === 'instructor'
      ? (q.data as InstructorDashboard | undefined)
      : undefined;
  const items = admin
    ? [
        {
          label: 'People on the platform',
          value: admin.totalUsers,
          detail: 'Registered accounts',
        },
        {
          label: 'New people',
          value: admin.newUsers7d,
          detail: 'Over the last 7 days',
        },
        {
          label: 'Courses to review',
          value: admin.courses?.inReview,
          detail: 'Awaiting your review',
        },
        {
          label: 'Open support tickets',
          value: admin.tickets?.open,
          detail: 'In the support queue',
        },
      ]
    : instructor
    ? [
        {
          label: 'Active learners',
          value: instructor.activeLearners?.value,
          detail:
            range === '7d' ? 'Over the last 7 days' : 'Over the last 30 days',
        },
        {
          label: 'Completion',
          value: instructor.completion?.value,
          detail: 'Server-reported completion',
        },
        {
          label: 'Work to grade',
          value: instructor.toGrade?.count,
          detail: 'Waiting for your feedback',
        },
        {
          label: 'Overdue grading',
          value: instructor.toGrade?.overdue,
          detail: 'Needs your attention',
        },
      ]
    : [];
  const points = admin?.signups ?? instructor?.engagement ?? [];
  const max = Math.max(1, ...points.map(p => p.value));
  return (
    <AccountFrame
      area={area}
      title={
        area === 'admin' ? 'Platform overview' : 'Your teaching, at a glance'
      }
    >
      {area === 'instructor' && (
        <div className={s.toolbar}>
          <span>Activity period</span>
          <select
            aria-label="Activity period"
            value={range}
            onChange={e => setRange(e.target.value)}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </div>
      )}
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <Metrics items={items} />
          <div className={s.detailGrid}>
            <section className={s.panel}>
              <div className={s.sectionHead}>
                <h2>
                  {area === 'admin'
                    ? 'New account activity'
                    : 'Learner engagement'}
                </h2>
                <span>From your platform</span>
              </div>
              {points.length ? (
                <div
                  className={s.chart}
                  role="img"
                  aria-label="Platform activity over time"
                >
                  {points.map(point => (
                    <div
                      key={point.date}
                      style={{height: `${(point.value / max) * 100}%`}}
                      title={`${point.date}: ${point.value}`}
                    />
                  ))}
                </div>
              ) : (
                <div className={s.empty}>
                  No activity recorded in this period.
                </div>
              )}
            </section>
            <section className={s.panel}>
              <h2>Keep things moving</h2>
              <p>
                {area === 'admin'
                  ? 'Review courses, help users and keep the platform running.'
                  : 'Return to your courses, support your learners and review their work.'}
              </p>
              {(area === 'admin'
                ? [
                    ['/admin/courses', 'Review courses'],
                    ['/admin/support/tickets', 'Open support inbox'],
                    ['/admin/users', 'Manage people'],
                  ]
                : [
                    ['/instructor/courses', 'Manage courses'],
                    ['/instructor/submissions', 'Review learner work'],
                    ['/instructor/students', 'See your learners'],
                  ]
              ).map(([href, label]) => (
                <p key={href}>
                  <Link href={href}>{label} →</Link>
                </p>
              ))}
            </section>
          </div>
          {admin && admin.attention.length > 0 && (
            <section className={s.panel}>
              <h2>Needs attention</h2>
              {admin.attention.map((item, i) => (
                <p key={i}>
                  {labelFor(at(item, 'title'))} · {labelFor(at(item, 'detail'))}
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </AccountFrame>
  );
}
function StaffList({area, config}: {area: StaffArea; config: StaffSection}) {
  const session = useSession();
  const q = usePagedApi<Row>(
    session?.user.role === area ? `${config.endpoint}?limit=20` : null,
  );
  const [filter, setFilter] = useState('');
  const [create, setCreate] = useState(false);
  const rows = q.items.filter(row =>
    config.columns.some(c =>
      labelFor(at(row, c.path)).toLowerCase().includes(filter.toLowerCase()),
    ),
  );
  return (
    <AccountFrame area={area} title={config.title}>
      <div className={s.toolbar}>
        <form onSubmit={e => e.preventDefault()}>
          <input
            aria-label="Filter loaded results"
            placeholder="Filter this list…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </form>
        {config.create && (
          <button className="primary" onClick={() => setCreate(!create)}>
            {create
              ? 'Close form'
              : config.create === 'course'
              ? '+ Create course'
              : config.create === 'invitation'
              ? '+ Invite someone'
              : '+ Add category'}
          </button>
        )}
      </div>
      {create && (
        <CreateRecord
          config={config}
          onDone={() => {
            setCreate(false);
            q.reload();
          }}
        />
      )}
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          {rows.length ? (
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    {config.columns.map(col => (
                      <th key={col.path}>{col.label}</th>
                    ))}
                    {config.detail && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={String(row.id ?? i)}>
                      {config.columns.map(col => (
                        <td key={col.path}>
                          {col.path === 'status' ? (
                            <span className={s.status}>
                              {labelFor(at(row, col.path))}
                            </span>
                          ) : (
                            labelFor(at(row, col.path))
                          )}
                        </td>
                      ))}
                      {config.detail && (
                        <td>
                          {typeof row.id === 'string' && (
                            <Link href={`${config.detail}/${row.id}`}>
                              Open →
                            </Link>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={s.empty}>
              <strong>
                {filter ? 'No matching results.' : 'Nothing here yet.'}
              </strong>
              {filter
                ? 'Try a different filter.'
                : 'Records will appear here when they are available from your platform.'}
            </div>
          )}
          <MoreResults {...q} />
        </>
      )}
    </AccountFrame>
  );
}
function CreateRecord({
  config,
  onDone,
}: {
  config: StaffSection;
  onDone: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('learner');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  return (
    <form
      className="support-form"
      onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const body =
            config.create === 'course'
              ? {title: name.trim()}
              : config.create === 'invitation'
              ? {email: email.trim(), role}
              : {name: name.trim()};
          const result = await apiRequest<{id: string}>(config.endpoint, {
            auth: true,
            method: 'POST',
            body,
            idempotent: config.create === 'invitation',
          });
          onDone();
          if (config.create === 'course')
            router.push(`/instructor/courses/${result.id}`);
        } catch (e) {
          setError(
            e instanceof Error ? e.message : 'Could not create this record.',
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>
        {config.create === 'course'
          ? 'Start with a course title'
          : config.create === 'invitation'
          ? 'Invite someone to yizelearn'
          : 'Add a course category'}
      </h2>
      {config.create === 'invitation' ? (
        <>
          <label>
            Email
            <input
              type="email"
              required
              placeholder="ap@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </label>
          <label>
            Role
            <select value={role} onChange={e => setRole(e.target.value)}>
              {['learner', 'instructor', 'manager', 'admin'].map(r => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <label>
          {config.create === 'course' ? 'Course title' : 'Category name'}
          <input
            required
            minLength={config.create === 'course' ? 3 : 2}
            maxLength={config.create === 'course' ? 120 : 60}
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </label>
      )}
      <button disabled={busy}>{busy ? 'Saving…' : 'Create'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
function StaffDetail({
  area,
  config,
  id,
}: {
  area: StaffArea;
  config: StaffSection;
  id: string;
}) {
  const session = useSession();
  const q = useApi<Row>(
    session?.user.role === area
      ? `${config.endpoint}/${encodeURIComponent(id)}`
      : null,
  );
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const isCourse = config.endpoint === `/${area}/courses`;
  async function action(suffix: string, body?: unknown, method = 'POST') {
    setBusy(true);
    setMessage('');
    try {
      await apiRequest(`${config.endpoint}/${id}${suffix}`, {
        auth: true,
        method,
        body,
      });
      q.reload();
      setMessage('Change saved.');
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : 'The change could not be saved.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <AccountFrame
      area={area}
      title={
        q.data
          ? labelFor(
              q.data.title ?? q.data.fullName ?? q.data.subject ?? config.title,
            )
          : config.title
      }
    >
      <div className={s.sectionHead}>
        <Link href={config.endpoint}>
          ← Back to {config.title.toLowerCase()}
        </Link>
      </div>
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          {area === 'instructor' && isCourse ? (
            <InstructorCourseEditor
              course={q.data as unknown as InstructorCourse}
              reload={q.reload}
            />
          ) : (
            <section className={s.panel}>
              <h2>Details</h2>
              <div className={s.detailGrid}>
                {Object.entries(q.data)
                  .filter(
                    ([key, value]) =>
                      ![
                        'id',
                        'permissions',
                        'messages',
                        'items',
                        'modules',
                        'events',
                        'audit',
                      ].includes(key) && !Array.isArray(value),
                  )
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt>{key.replace(/([A-Z])/g, ' $1')}</dt>
                      <dd>{labelFor(value)}</dd>
                    </div>
                  ))}
              </div>
            </section>
          )}
          {area === 'admin' && isCourse && (
            <section className={s.panel}>
              <h2>Course review</h2>
              <p>
                Review the course before approving it. Publishing permissions
                are enforced by the API.
              </p>
              <div className={s.toolbar}>
                <button
                  className="primary"
                  disabled={busy || q.data.status !== 'in_review'}
                  onClick={() => action('/approve')}
                >
                  Approve course
                </button>
              </div>
              <form
                className="support-form"
                onSubmit={e => {
                  e.preventDefault();
                  action('/request-changes', {comment: note.trim()});
                }}
              >
                <label>
                  Changes needed
                  <textarea
                    required
                    maxLength={2000}
                    value={note}
                    onChange={e => setNote(e.target.value)}
                  />
                </label>
                <button disabled={busy || q.data.status !== 'in_review'}>
                  Request changes
                </button>
              </form>
            </section>
          )}
          {config.endpoint === '/instructor/submissions' && (
            <form
              className="support-form"
              onSubmit={e => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                action(
                  '/grade',
                  {score: Number(form.get('score')), feedback: note},
                  'PUT',
                );
              }}
            >
              <h2>Grade this submission</h2>
              <label>
                Score
                <input
                  name="score"
                  type="number"
                  min="0"
                  max={
                    typeof q.data.maxScore === 'number'
                      ? q.data.maxScore
                      : undefined
                  }
                  step="any"
                  required
                />
              </label>
              <label>
                Feedback
                <textarea
                  value={note}
                  maxLength={5000}
                  onChange={e => setNote(e.target.value)}
                />
              </label>
              <button disabled={busy}>Save grade</button>
            </form>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </AccountFrame>
  );
}
function InstructorCourseEditor({
  course,
  reload,
}: {
  course: InstructorCourse;
  reload: () => void;
}) {
  const [title, setTitle] = useState(course.title);
  const [subtitle, setSubtitle] = useState(course.subtitle ?? '');
  const [about, setAbout] = useState(course.about ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const checklist = useApi<Row>(
    `/instructor/courses/${course.id}/publish-checklist`,
  );
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await apiRequest(`/instructor/courses/${course.id}`, {
        auth: true,
        method: 'PATCH',
        body: {
          title: title.trim(),
          subtitle: subtitle.trim() || null,
          about: about.trim() || null,
        },
      });
      reload();
      setMessage('Course details saved.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to save.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form className="support-form" onSubmit={save}>
        <h2>Course details</h2>
        <label>
          Title
          <input
            value={title}
            required
            minLength={3}
            maxLength={120}
            onChange={e => setTitle(e.target.value)}
          />
        </label>
        <label>
          Subtitle
          <input
            value={subtitle}
            maxLength={160}
            onChange={e => setSubtitle(e.target.value)}
          />
        </label>
        <label>
          About this course
          <textarea
            rows={6}
            value={about}
            maxLength={5000}
            onChange={e => setAbout(e.target.value)}
          />
        </label>
        <button disabled={busy}>
          {busy ? 'Saving…' : 'Save course details'}
        </button>
      </form>
      <section className={s.panel}>
        <h2>Publishing</h2>
        <p>
          Current status:{' '}
          <span className={s.status}>{course.status.replaceAll('_', ' ')}</span>
        </p>
        {checklist.error && <ApiState {...checklist} />}
        <p>
          The server checks curriculum, pricing, media and course requirements
          before accepting a review request.
        </p>
        <button
          className="primary"
          disabled={busy || ['in_review', 'published'].includes(course.status)}
          onClick={async () => {
            setBusy(true);
            try {
              await apiRequest(`/instructor/courses/${course.id}/publish`, {
                auth: true,
                method: 'POST',
              });
              reload();
              checklist.reload();
              setMessage('Course submitted for review.');
            } catch (e) {
              setMessage(
                e instanceof Error
                  ? e.message
                  : 'Submission could not be completed.',
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          Submit for review
        </button>
      </section>
      {message && <p role="status">{message}</p>}
    </>
  );
}
