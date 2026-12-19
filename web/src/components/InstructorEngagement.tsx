'use client';

import {AddGlyph, GoBack, GoRight} from '@/components/Glyph';
import {formatDate, formatDateTime} from '@/lib/format';
import Link from 'next/link';
import { useState } from 'react';
import { apiRequest, useSession } from '@/lib/session';
import { useApi, usePagedApi } from '@/lib/use-api';
import { AccountFrame, ApiState, MoreResults } from './AccountFrame';
import { SlideDrawer } from './SlideDrawer';
import { CustomSelect } from './CustomSelect';
import { CustomDateTimeSelect } from './DateTimeSelect';
import s from './Workspace.module.css';

type UserRef = {
  id: string;
  fullName: string;
  initials: string;
  avatarUrl: string | null;
};

type DiscussionThread = {
  id: string;
  lessonId: string;
  courseId: string;
  lessonTitle: string;
  title: string | null;
  body: string;
  author: UserRef;
  replyCount: number;
  hasInstructorReply: boolean;
  createdAt: string;
  isMine: boolean;
};

type DiscussionReply = {
  id: string;
  body: string;
  author: UserRef;
  isInstructor: boolean;
  isMe: boolean;
  createdAt: string;
};

type DiscussionThreadDetail = {
  thread: DiscussionThread;
  replies: DiscussionReply[];
};

type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: {
    type: string;
    cohortId?: string | null;
    courseId?: string | null;
  };
  audienceLabel: string;
  status: string;
  sendAt: string | null;
  sentAt: string | null;
  recipientCount: number;
  createdBy?: UserRef | null;
  createdAt: string;
};

const fmtDateTime = (iso: string) =>
  formatDateTime(iso);

export function InstructorDiscussions({ threadId }: { threadId?: string }) {
  if (threadId) return <DiscussionDetail id={threadId} />;
  return <DiscussionList />;
}

function DiscussionList() {
  const allowed = useSession()?.user.role === 'instructor';
  const courses = usePagedApi<{ id: string; title: string }>(
    allowed ? '/instructor/courses?limit=50' : null,
  );
  const [courseId, setCourseId] = useState('');
  const [unanswered, setUnanswered] = useState(false);

  const params = new URLSearchParams({ limit: '20' });
  if (courseId) params.set('courseId', courseId);
  if (unanswered) params.set('unanswered', 'true');

  const q = usePagedApi<DiscussionThread>(
    allowed ? `/instructor/discussions?${params.toString()}` : null,
  );

  return (
    <AccountFrame
      area="instructor"
      title="Discussions"
      description="Questions and conversations from learners in your courses."
    >
      <div className={s.toolbar}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', flex: 1 }}>
          <div style={{ minWidth: 220, flex: '0 1 280px' }}>
            <CustomSelect
              aria-label="Filter by course"
              value={courseId || '__all__'}
              onValueChange={v => setCourseId(v === '__all__' ? '' : v)}
            >
              <option value="__all__">All courses</option>
              {courses.items.map(c => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </CustomSelect>
          </div>
          <button
            type="button"
            className={unanswered ? 'primary' : s.btnLink}
            aria-pressed={unanswered}
            onClick={() => setUnanswered(u => !u)}
          >
            {unanswered ? 'Showing unanswered only' : 'Unanswered only'}
          </button>
        </div>
      </div>

      {!q.data ? (
        <ApiState {...q} />
      ) : q.items.length ? (
        <>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Lesson</th>
                  <th>Learner</th>
                  <th>Replies</th>
                  <th>Status</th>
                  <th>Asked</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {q.items.map(thread => (
                  <tr key={thread.id}>
                    <td data-label="<tr>
                  <th>Question" style={{ whiteSpace: 'normal', maxWidth: 320 }}>
                      <strong>{thread.title || thread.body.slice(0, 80)}</strong>
                    </td>
                    <td data-label="Lesson">{thread.lessonTitle}</td>
                    <td data-label="Learner">{thread.author?.fullName ?? 'Learner'}</td>
                    <td data-label="Replies">{thread.replyCount}</td>
                    <td data-label="Status">
                      <span className={s.status}>
                        {thread.hasInstructorReply ? 'Answered' : 'Needs reply'}
                      </span>
                    </td>
                    <td data-label="Asked">{formatDate(thread.createdAt)}</td>
                    <td data-label="">
                      <Link
                        className={s.btnCompact}
                        href={`/instructor/discussions/${encodeURIComponent(thread.id)}`}
                      >
                        Open<GoRight />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <MoreResults {...q} />
        </>
      ) : (
        <div className={s.empty}>
          <strong>
            {unanswered
              ? 'No unanswered questions right now.'
              : 'No discussions yet.'}
          </strong>
          <p>
            {unanswered
              ? 'You are all caught up on learner questions.'
              : 'Questions learners post inside your lessons will appear here.'}
          </p>
          {unanswered && (
            <button
              type="button"
              className={s.btnLink}
              onClick={() => setUnanswered(false)}
            >
              Show all discussions
            </button>
          )}
        </div>
      )}
    </AccountFrame>
  );
}

function DiscussionDetail({ id }: { id: string }) {
  const allowed = useSession()?.user.role === 'instructor';
  const q = useApi<DiscussionThreadDetail>(
    allowed ? `/discussions/${encodeURIComponent(id)}` : null,
  );
  const [replyBody, setReplyBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyBody.trim()) return;
    setBusy(true);
    setMessage('');
    try {
      await apiRequest(`/discussions/${encodeURIComponent(id)}/replies`, {
        auth: true,
        method: 'POST',
        body: { body: replyBody.trim() },
      });
      setReplyBody('');
      q.reload();
      setMessage('Reply posted.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not post reply.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteReply(replyId: string) {
    setBusy(true);
    setMessage('');
    try {
      await apiRequest(
        `/discussions/${encodeURIComponent(id)}/replies/${encodeURIComponent(replyId)}`,
        { auth: true, method: 'DELETE' },
      );
      q.reload();
      setMessage('Reply deleted.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not delete reply.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountFrame
      area="instructor"
      title={q.data?.thread.title || 'Discussion thread'}
      description={
        q.data ? `Lesson: ${q.data.thread.lessonTitle}` : 'Learner question and replies.'
      }
    >
      <div className={s.sectionHead}>
        <Link className={s.backBtn} href="/instructor/discussions">
          <GoBack />Back to discussions
        </Link>
      </div>

      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <section className={s.panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <strong>{q.data.thread.author.fullName}</strong>
              <span className={s.status}>
                {fmtDateTime(q.data.thread.createdAt)}
              </span>
            </div>
            <p style={{ color: 'var(--ink)', whiteSpace: 'pre-wrap', margin: 0 }}>
              {q.data.thread.body}
            </p>
          </section>

          <section className={s.panel}>
            <h2>Replies ({q.data.replies.length})</h2>
            {!q.data.replies.length ? (
              <p>No replies yet. Be the first to respond below.</p>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                {q.data.replies.map(r => (
                  <article
                    key={r.id}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      border: '1px solid var(--sand-line)',
                      background: r.isInstructor ? 'var(--blue50)' : 'var(--cream)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <span>
                        <strong>{r.author.fullName}</strong>{' '}
                        {r.isInstructor && (
                          <span className={s.status}>Instructor</span>
                        )}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <small style={{ color: 'var(--muted)' }}>
                          {fmtDateTime(r.createdAt)}
                        </small>
                        {r.isMe && (
                          <button
                            type="button"
                            className={s.btnCompact}
                            disabled={busy}
                            onClick={() => deleteReply(r.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ margin: 0, color: 'var(--ink)', whiteSpace: 'pre-wrap' }}>
                      {r.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <form className="support-form" onSubmit={sendReply}>
            <h2>Post a reply</h2>
            <label>
              Your response
              <textarea
                required
                rows={4}
                maxLength={5000}
                value={replyBody}
                onChange={e => setReplyBody(e.target.value)}
                placeholder="Write a helpful answer for your learner…"
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? 'Posting…' : 'Post reply'}
            </button>
            {message && <p role="status">{message}</p>}
          </form>
        </>
      )}
    </AccountFrame>
  );
}

export function InstructorAnnouncements({
  announcementId,
}: {
  announcementId?: string;
}) {
  if (announcementId) return <AnnouncementDetail id={announcementId} />;
  return <AnnouncementList />;
}

function AnnouncementList() {
  const allowed = useSession()?.user.role === 'instructor';
  const [statusFilter, setStatusFilter] = useState('');
  const [compose, setCompose] = useState(false);
  const [timing, setTiming] = useState<'now' | 'schedule'>('now');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const courses = usePagedApi<{ id: string; title: string }>(
    allowed ? '/instructor/courses?limit=50' : null,
  );
  const params = new URLSearchParams({ limit: '20' });
  if (statusFilter) params.set('status', statusFilter);

  const q = usePagedApi<Announcement>(
    allowed ? `/instructor/announcements?${params.toString()}` : null,
  );

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const courseId = String(f.get('courseId') ?? '').trim();
    const title = String(f.get('title') ?? '').trim();
    const body = String(f.get('body') ?? '').trim();
    const sendAtRaw = String(f.get('sendAt') ?? '').trim();

    if (!courseId) {
      setError('Choose a course for this announcement.');
      return;
    }
    if (timing === 'schedule' && !sendAtRaw) {
      setError('Choose a date and time to schedule this announcement.');
      return;
    }

    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await apiRequest<Announcement>('/instructor/announcements', {
        auth: true,
        method: 'POST',
        body: {
          courseId,
          title,
          body,
          ...(timing === 'schedule' && sendAtRaw
            ? { sendAt: new Date(sendAtRaw).toISOString() }
            : {}),
        },
      });
      form.reset();
      setTiming('now');
      setCompose(false);
      setFeedback(
        timing === 'schedule'
          ? 'Announcement scheduled.'
          : 'Announcement sent to your learners.',
      );
      q.reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send announcement.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountFrame
      area="instructor"
      title="Announcements"
      description="Send updates and scheduled notices to learners enrolled in your courses."
    >
      {feedback && <p role="status">{feedback}</p>}
      <div className={s.toolbar}>
        <div style={{ minWidth: 200 }}>
          <CustomSelect
            aria-label="Filter announcements by status"
            value={statusFilter || '__all__'}
            onValueChange={v => setStatusFilter(v === '__all__' ? '' : v)}
          >
            <option value="__all__">All statuses</option>
            <option value="sent">Sent</option>
            <option value="scheduled">Scheduled</option>
            <option value="draft">Draft</option>
          </CustomSelect>
        </div>
        <button
          type="button"
          className="primary"
          onClick={() => {
            setCompose(c => !c);
            setError('');
          }}
        >
          {compose ? 'Close form' : <><AddGlyph />New announcement</>}
        </button>
      </div>

      <SlideDrawer
        open={compose}
        title="New announcement"
        subtitle="Send an update now or schedule it for later."
        onClose={() => setCompose(false)}
      >
        <form className="support-form" onSubmit={handleCreate}>
          <label>
            Course
            <CustomSelect name="courseId" required defaultValue="">
              <option value="" disabled>
                Choose a course
              </option>
              {courses.items.map(c => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </CustomSelect>
          </label>
          <label>
            Title
            <input
              name="title"
              required
              minLength={3}
              maxLength={120}
              placeholder="e.g. New practice exercise added"
            />
          </label>
          <label>
            Message
            <textarea
              name="body"
              required
              rows={5}
              maxLength={5000}
              placeholder="Write your update for enrolled learners…"
            />
          </label>
          <label>
            Delivery
            <CustomSelect
              value={timing}
              onValueChange={v => setTiming(v as 'now' | 'schedule')}
            >
              <option value="now">Send immediately</option>
              <option value="schedule">Schedule for later</option>
            </CustomSelect>
          </label>
          {timing === 'schedule' && (
            <label>
              Send date and time · your local timezone
              <CustomDateTimeSelect
                name="sendAt"
                required
                aria-label="Announcement send date and time"
              />
            </label>
          )}
          <button className="primary" disabled={busy || !courses.items.length}>
            {busy
              ? 'Sending…'
              : timing === 'schedule'
              ? 'Schedule announcement'
              : 'Send announcement'}
          </button>
          {!courses.items.length && !courses.loading && (
            <p role="status">Create a course first before sending an announcement.</p>
          )}
          {error && <p role="alert">{error}</p>}
        </form>
      </SlideDrawer>

      {!q.data ? (
        <ApiState {...q} />
      ) : q.items.length ? (
        <>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Announcement</th>
                  <th>Audience</th>
                  <th>Status</th>
                  <th>Recipients</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {q.items.map(item => (
                  <tr key={item.id}>
                    <td data-label="<tr>
                  <th>Announcement">{item.title}</td>
                    <td data-label="Audience">{item.audienceLabel}</td>
                    <td data-label="Status">
                      <span className={s.status}>
                        {item.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td data-label="Recipients">{item.recipientCount}</td>
                    <td data-label="Date">
                      {formatDate(item.sentAt ?? item.sendAt ?? item.createdAt)}
                    </td>
                    <td data-label="">
                      <Link
                        className={s.btnCompact}
                        href={`/instructor/announcements/${encodeURIComponent(item.id)}`}
                      >
                        Open<GoRight />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <MoreResults {...q} />
        </>
      ) : (
        <div className={s.empty}>
          <strong>No announcements yet.</strong>
          <p>
            Share updates, reminders, or new resources with learners enrolled in
            your courses.
          </p>
        </div>
      )}
    </AccountFrame>
  );
}

function AnnouncementDetail({ id }: { id: string }) {
  const allowed = useSession()?.user.role === 'instructor';
  const q = useApi<Announcement>(
    allowed ? `/instructor/announcements/${encodeURIComponent(id)}` : null,
  );

  return (
    <AccountFrame
      area="instructor"
      title={q.data?.title ?? 'Announcement'}
      description="Announcement details and delivery status."
    >
      <div className={s.sectionHead}>
        <Link className={s.backBtn} href="/instructor/announcements">
          <GoBack />Back to announcements
        </Link>
      </div>

      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <section className={s.panel}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 16,
            }}
          >
            <span className={s.status}>{q.data.status.replaceAll('_', ' ')}</span>
            <small style={{ color: 'var(--muted)' }}>
              {q.data.audienceLabel} · {q.data.recipientCount} recipients
            </small>
          </div>
          <p style={{ color: 'var(--ink)', whiteSpace: 'pre-wrap', fontSize: 15, lineHeight: 1.7 }}>
            {q.data.body}
          </p>
          <div className={s.detailGrid} style={{ marginTop: 24 }}>
            <div>
              <dt>Created</dt>
              <dd>{fmtDateTime(q.data.createdAt)}</dd>
            </div>
            {q.data.sentAt && (
              <div>
                <dt>Sent</dt>
                <dd>{fmtDateTime(q.data.sentAt)}</dd>
              </div>
            )}
            {q.data.sendAt && !q.data.sentAt && (
              <div>
                <dt>Scheduled for</dt>
                <dd>{fmtDateTime(q.data.sendAt)}</dd>
              </div>
            )}
          </div>
        </section>
      )}
    </AccountFrame>
  );
}
