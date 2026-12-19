'use client';
import {AddGlyph, GoBack, GoRight} from '@/components/Glyph';
import {formatDate, words} from '@/lib/format';
import {CustomSelect} from './CustomSelect';
import Link from 'next/link';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiRequest, useSession } from '@/lib/session';
import { useApi, usePagedApi } from '@/lib/use-api';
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
import { formatMoney } from '@/lib/courses';
import { InstructorProfile } from './InstructorProfile';
import { CohortWorkspace } from './CohortWorkspace';
import { InstructorStudio } from './InstructorStudio';
import { InstructorLive } from './LiveClasses';
import {
  InstructorAnnouncements,
  InstructorDiscussions,
} from './InstructorEngagement';
import { InstructorApplications } from './InstructorApplications';
import { AccountFrame, ApiState, MoreResults } from './AccountFrame';
import { SlideDrawer } from './SlideDrawer';
import { WorkspaceIcon } from './WorkspaceIcon';
import { RecordActions, TicketThread } from './StaffActions';
import { CourseReview } from './CourseReview';
import type { Ticket } from '@/lib/api-contract';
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
      ? formatDate(value)
      // codes like "in_review" or "active" become words; names, emails and references stay as written
      : /^[a-z]+(_[a-z]+)*$/.test(value) ? words(value) : value;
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
const FIELD_NAMES: Record<string, string> = {
  cardLast4: 'Card ending', coursesCount: 'Courses', createdAt: 'Created', failureReason: 'Why it failed', ip: 'IP address', joinedAt: 'Joined', lastActiveAt: 'Last active',
  lastCheckAt: 'Last checked', mfaEnabled: 'Two-step sign-in', orderNumber: 'Order number', paidAt: 'Paid', pdfReady: 'PDF ready', providerReference: 'Payment reference',
  scorePct: 'Score (%)', suspendReason: 'Why suspended', suspendedAt: 'Suspended', updatedAt: 'Updated', issuedAt: 'Issued', issuedBy: 'Issued by',
};
function fieldName(key: string) {
  const spaced = key.replace(/([A-Z])/g, ' $1').toLowerCase();
  return FIELD_NAMES[key] ?? spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
function Metrics({
  items,
}: {
  items: { label: string; value: unknown; detail: string }[];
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
  const pathname = usePathname();
  const prefix = `/${area}`;
  const activeSegments =
    pathname === prefix
      ? []
      : pathname?.startsWith(`${prefix}/`)
        ? pathname
            .slice(prefix.length + 1)
            .split('/')
            .filter(Boolean)
            .map(seg => {
              try {
                return decodeURIComponent(seg);
              } catch {
                return seg;
              }
            })
        : segments;
  if (area === 'instructor' && activeSegments[0] === 'profile')
    return <InstructorProfile />;
  if (area === 'instructor' && activeSegments[0] === 'live-sessions')
    return <InstructorLive />;
  if (area === 'instructor' && activeSegments[0] === 'discussions')
    return <InstructorDiscussions threadId={activeSegments[1]} />;
  if (area === 'instructor' && activeSegments[0] === 'announcements')
    return <InstructorAnnouncements announcementId={activeSegments[1]} />;
  if (area === 'admin' && activeSegments[0] === 'instructor-applications')
    return <InstructorApplications />;
  if (area === 'admin' && activeSegments[0] === 'cohorts')
    return <CohortWorkspace area="admin" id={activeSegments[1]} />;
  const sectionKey =
    activeSegments[0] === 'support' ? 'support/tickets' : activeSegments[0];
  const id = activeSegments[0] === 'support' ? activeSegments[2] : activeSegments[1];
  const config = sectionKey ? staffSections[area][sectionKey] : undefined;
  if (sectionKey && !config)
    return (
      <AccountFrame area={area} title="Page not found">
        <div className={s.empty}>
          <strong>This workspace page does not exist.</strong>
          <Link className={s.btnLink} href={`/${area}`}>Back to overview<GoRight /></Link>
        </div>
      </AccountFrame>
    );
  if (config && id) return <StaffDetail key={`${config.endpoint}:${id}`} area={area} config={config} id={id} />;
  return config ? (
    <StaffList key={config.endpoint} area={area} config={config} />
  ) : (
    <StaffOverview area={area} />
  );
}
const ATTENTION_LINKS = {
  courses: '/admin/courses', payments: '/admin/payments', integrations: '/admin/integrations',
  refunds: '/admin/refunds', privacy: '/admin/privacy-requests', tickets: '/admin/support/tickets',
} as const;
function StaffOverview({ area }: { area: StaffArea }) {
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
          <CustomSelect
            aria-label="Activity period"
            value={range}
            onValueChange={value => setRange(value)}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </CustomSelect>
        </div>
      )}
      {!q.data ? (
        <ApiState {...q} shape="stats" />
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
                      style={{ height: `${(point.value / max) * 100}%` }}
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
              <div className={s.actionList}>
                {(area === 'admin'
                  ? [
                      ['/admin/users', 'Add a user'],
                      ['/admin/invitations', 'Invite an instructor'],
                      ['/admin/instructor-applications', 'Review instructor applications'],
                      ['/admin/categories', 'Add course categories'],
                      ['/admin/courses', 'Review courses'],
                      ['/admin/support/tickets', 'Open support inbox'],
                    ]
                  : [
                      ['/instructor/courses', 'Manage courses'],
                      ['/instructor/submissions', 'Review learner work'],
                      ['/instructor/students', 'See your learners'],
                      ['/instructor/discussions', 'Answer discussions'],
                      ['/instructor/announcements', 'Send announcement'],
                    ]
                ).map(([href, label]) => (
                  <Link key={href} className={s.btnLink} href={href}>
                    {label}<GoRight />
                  </Link>
                ))}
              </div>
            </section>
          </div>
          {admin && admin.attention.length > 0 && (
            <section className={s.panel}>
              <h2>Needs attention</h2>
              {admin.attention.map((item, i) => (
                <p key={i}>
                  <strong>{item.title}</strong><br/>{item.subtitle}
                  {' '}<Link className={s.btnCompact} href={ATTENTION_LINKS[item.target.kind]}>Review<GoRight /></Link>
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </AccountFrame>
  );
}
function StaffList({
  area,
  config,
}: {
  area: StaffArea;
  config: StaffSection;
}) {
  const session = useSession();
  const q = usePagedApi<Row>(
    session?.user.role === area ? `${config.endpoint}?limit=20` : null,
  );
  const [filter, setFilter] = useState('');
  const [create, setCreate] = useState(false);
  const [success, setSuccess] = useState('');
  const canInvite = config.endpoint === '/admin/users';
  const canCreate = !!config.create || canInvite;
  const createConfig = canInvite ? staffSections.admin.invitations : config;
  const rows = q.items.filter(row =>
    config.columns.some(c =>
      labelFor(at(row, c.path)).toLowerCase().includes(filter.toLowerCase()),
    ),
  );
  return (
    <AccountFrame area={area} title={config.title}>
      <p>{config.description}</p>
      {canInvite && <section className={s.panel}><h2>Bring people onto your platform</h2><p>Add learners, instructors, institutional managers or administrators by email invitation. They use their secure email link to finish setting up their account.</p><p>To add a tutor, choose Instructor in the form below. Public registration currently creates learner accounts only.</p></section>}
      {success && <p role="status">{success}</p>}
      <div className={s.toolbar}>
        <form onSubmit={e => e.preventDefault()}>
          <input
            aria-label="Filter loaded results"
            placeholder="Filter this list…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </form>
        {canCreate && (
          <button className="primary" onClick={() => setCreate(!create)}>
            {create
              ? 'Close form'
              : <><AddGlyph />{canInvite ? 'Add user' : config.create === 'course'
              ? 'Create course'
              : config.create === 'invitation'
              ? 'Invite someone'
              : 'Add category'}</>}
          </button>
        )}
      </div>
      <SlideDrawer
        open={create}
        title={
          canInvite ? 'Add user' : config.create === 'course'
            ? 'New course'
            : config.create === 'invitation'
            ? 'Invite someone'
            : 'Add category'
        }
        onClose={() => setCreate(false)}
      >
        <CreateRecord
          config={createConfig}
          onDone={() => {
            setSuccess(createConfig.create === 'invitation' ? 'Invitation sent. The recipient must open their email link to finish registration.' : 'Record created.');
            setCreate(false);
            q.reload();
          }}
        />
      </SlideDrawer>
      {!q.data ? (
        <ApiState {...q} shape="table" />
      ) : (
        <>
          {rows.length ? (
            config.create === 'course' ? (
              <div className={s.courseGrid}>
                {rows.map((row, i) => {
                  const id = String(at(row, config.idPath ?? 'id') ?? i);
                  const thumb = at(row, 'thumbnailUrl');
                  const status = String(at(row, 'status') ?? 'draft');
                  const lessons = Number(at(row, 'lessonCount') ?? 0);
                  const learners = Number(at(row, 'learnersCount') ?? 0);
                  return (
                    <article key={id} className={s.courseCard}>
                      <div className={s.courseThumb}>
                        {typeof thumb === 'string' && thumb ? (
                          <img src={thumb} alt="" />
                        ) : (
                          <div className={s.courseThumbArt}>
                            <WorkspaceIcon kind="book" />
                          </div>
                        )}
                      </div>
                      <div className={s.courseBody}>
                        <span className={s.status}>{status.replaceAll('_', ' ')}</span>
                        <h3>{labelFor(at(row, 'title'))}</h3>
                        <p className={s.courseMeta}>
                          {lessons} {lessons === 1 ? 'lesson' : 'lessons'} · {learners}{' '}
                          {learners === 1 ? 'learner' : 'learners'}
                        </p>
                        {config.detail && (
                          <Link
                            className={s.courseOpenBtn}
                            href={`${config.detail}/${encodeURIComponent(id)}`}
                          >
                            View details<GoRight />
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
                <button
                  type="button"
                  className={s.courseAddCard}
                  onClick={() => setCreate(true)}
                >
                  <strong>Expand your catalog</strong>
                  <span>Create a new course and upload your lessons.</span>
                  <b><AddGlyph />Create course</b>
                </button>
              </div>
            ) : (
              <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    {config.columns.map(col => (
                      <th key={col.path}>{col.label}</th>
                    ))}
                    {(config.detail || config.actions) && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={String(row.id ?? i)}>
                      {config.columns.map(col => (
                        <td key={col.path} data-label={col.label}>
                          {col.path === 'status' ? (
                            <span className={s.status}>
                              {labelFor(at(row, col.path))}
                            </span>
                          ) : col.path === 'orderNumber' ? (
                            `#${String(at(row, col.path))}`
                          ) : (
                            labelFor(at(row, col.path))
                          )}
                        </td>
                      ))}
                      {config.actions && !config.detail && (
                        <td data-label="Actions">
                          <RecordActions kind={config.actions} row={row} done={q.reload} />
                        </td>
                      )}
                      {config.detail && (
                        <td data-label="">
                          {typeof at(row, config.idPath ?? 'id') === 'string' && (
                            <Link
                              className={s.btnCompact}
                              href={`${config.detail}/${encodeURIComponent(String(at(row, config.idPath ?? 'id')))}`}
                            >
                              Open<GoRight />
                            </Link>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )
          ) : (
            <div className={s.empty}>
              <strong>
                {filter ? 'No matching results.' : config.title + ' will appear here.'}
              </strong>
              {filter
                ? 'Try a different filter.'
                : config.endpoint === '/admin/courses' ? 'Invite an instructor to create a course. Submitted courses will be available here for review.'
                : config.endpoint === '/admin/payments' ? 'Payments appear after learners complete checkout. Review payment integration setup before accepting paid enrollments.'
                : config.endpoint === '/admin/refunds' ? 'Refund requests appear here when a learner requests a refund on an eligible order.'
                : config.endpoint === '/admin/privacy-requests' ? 'Requests appear here when someone asks for their data or to delete their account.'
                : config.endpoint === '/admin/certificates' ? 'Certificates appear after learners meet their course completion requirements and certificates are issued.'
                : config.endpoint === '/admin/audit-logs' ? 'The backend has returned no audit events. Critical admin changes should be recorded here by the server.'
                : config.endpoint === '/admin/support/tickets' ? 'Support tickets submitted by learners and instructors will appear here.'
                : canCreate ? 'Use the action above to add your first record.' : 'The API returned no records for this section.'}
              {!filter && config.endpoint === '/admin/courses' && <p><Link className={s.btnLink} href="/admin/invitations">Invite an instructor<GoRight /></Link></p>}
              {!filter && config.endpoint === '/admin/payments' && <p><Link className={s.btnLink} href="/admin/integrations/payments">Review payment setup<GoRight /></Link></p>}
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
  const [inviteMessage, setInviteMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  return (
    <form
      className="support-form"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--sand-line)',
        borderRadius: 16,
        padding: 24,
        marginBottom: 20,
        boxShadow: '0 4px 20px rgb(20 45 75 / 4%)',
      }}
      onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const body =
            config.create === 'course'
              ? { title: name.trim() }
              : config.create === 'invitation'
              ? { email: email.trim(), role, ...(inviteMessage.trim() ? {message: inviteMessage.trim()} : {}) }
              : { name: name.trim() };
          const result = await apiRequest<{ id: string }>(config.endpoint, {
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
            <CustomSelect value={role} onValueChange={value => setRole(value)}>
              {['learner', 'instructor', 'manager', 'admin'].map(r => (
                <option key={r} value={r}>{({learner: 'Student', instructor: 'Instructor', manager: 'Institutional manager', admin: 'Administrator'} as Record<string, string>)[r]}</option>
              ))}
            </CustomSelect>
          </label>
          <label>Message (optional)<textarea maxLength={500} value={inviteMessage} onChange={e => setInviteMessage(e.target.value)} placeholder="Tell them why you are inviting them…"/></label>
          <p>The selected role determines their platform access. The recipient must accept the invitation before using their workspace.</p>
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
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : config.create === 'invitation' ? 'Send invitation' : 'Create'}</button>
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
    true,
    // keep the page on screen while an action reloads it
    true,
  );
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const isCourse = config.endpoint === `/${area}/courses`;
  const isTicket = config.endpoint === '/admin/support/tickets';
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
        <Link className={s.backBtn} href={config.endpoint}>
          <GoBack />Back to {config.title.toLowerCase()}
        </Link>
      </div>
      {!q.data ? (
        <ApiState {...q} shape="form" />
      ) : (
        <>
          {area === 'instructor' && isCourse ? (
            <InstructorStudio
              key={`${session?.user.id}:${id}`}
              course={q.data as unknown as InstructorCourse}
              reload={q.reload}
            />
          ) : area === 'admin' && isCourse ? (
            <CourseReview course={q.data as unknown as Parameters<typeof CourseReview>[0]['course']} reload={q.reload} />
          ) : isTicket ? (
            <TicketThread ticket={q.data as unknown as Ticket} reload={q.reload} />
          ) : (
            <section className={s.panel}>
              <h2>Details</h2>
              <dl className={s.facts}>
                {Object.entries(q.data)
                  .filter(
                    ([key, value]) =>
                      !/^(id|initials|permissions|messages|items|modules|events|audit)$|Id$|Url$/.test(key) && !Array.isArray(value),
                  )
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt>{fieldName(key)}</dt>
                      <dd>{labelFor(value)}</dd>
                    </div>
                  ))}
              </dl>
              {config.actions && <RecordActions kind={config.actions} row={q.data} done={q.reload} />}
            </section>
          )}
          {config.endpoint === '/admin/integrations' && (
            <section className={s.panel}>
              <h2>Connection status</h2>
              <p>{q.data.configured ? 'Configuration is present.' : 'Configuration is missing.'} {q.data.enabled ? 'This integration is enabled.' : 'This integration is disabled.'}</p>
              {typeof q.data.lastError === 'string' && <p role="alert">{q.data.lastError}</p>}
              <p>Connection checks use the live service. An unconfigured service cannot process real requests.</p>
              <h3>Configuration</h3>
              <dl>{Object.entries((q.data.config as Row) ?? {}).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{labelFor(value)}</dd></div>)}</dl>
              <h3>Credential availability</h3>
              <dl>{Object.entries((q.data.secrets as Row) ?? {}).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value ? 'Configured' : 'Missing'}</dd></div>)}</dl>
              <p>Ask the platform administrator to configure missing credentials through the approved deployment process. Credential values are never returned here.</p>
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
                  { score: Number(form.get('score')), feedback: note },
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
