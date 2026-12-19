'use client';
import {GoOut} from '@/components/Glyph';
import Link from 'next/link';
import { useState } from 'react';
import { apiRequest, useSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';
import type { InstructorProfile as Profile } from '@/lib/api-contract';
import { AccountFrame, ApiState } from './AccountFrame';
import s from './DashboardPage.module.css';
import ws from './Workspace.module.css';

export function InstructorProfile() {
  const session = useSession();
  const q = useApi<Profile>(
    session?.user.role === 'instructor' ? '/me/instructor-profile' : null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const initials = (q.data?.fullName ?? session?.user.fullName ?? 'IN')
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AccountFrame area="instructor" title="Teaching profile">
      {!q.data ? (
        <ApiState {...q} shape="form" />
      ) : (
        <div className={s.profilePage}>
          <section className={s.profileCard}>
            <div className={s.profileHeader}>
              <div className={s.profileAvatar}>{initials}</div>
              <div className={s.profileIdentity}>
                <h2>{q.data.fullName}</h2>
                <p>
                  {q.data.headline || 'Add a teaching headline so learners know your focus'}
                </p>
                <div className={s.profileMeta}>
                  <span className={s.roleBadge}>Instructor</span>
                  <span>
                    {q.data.stats.coursesCount}{' '}
                    {q.data.stats.coursesCount === 1 ? 'course' : 'courses'}
                  </span>
                  <span>
                    {q.data.stats.learnersCount}{' '}
                    {q.data.stats.learnersCount === 1 ? 'learner' : 'learners'}
                  </span>
                  {q.data.stats.ratingAvg != null && (
                    <span>★ {q.data.stats.ratingAvg.toFixed(1)}</span>
                  )}
                </div>
              </div>
              {session?.user.id && (
                <Link
                  className={ws.btnLink}
                  href={`/instructors/${encodeURIComponent(session.user.id)}`}
                >
                  View public profile<GoOut />
                </Link>
              )}
            </div>

            <form
              key={q.data.updatedAt}
              className={s.profileForm}
              onSubmit={async e => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                setBusy(true);
                setMessage('');
                setIsError(false);
                try {
                  await apiRequest('/me/instructor-profile', {
                    auth: true,
                    method: 'PUT',
                    body: {
                      fullName: String(f.get('name')).trim(),
                      headline: String(f.get('headline')).trim() || null,
                      bio: String(f.get('bio')).trim() || null,
                      website: String(f.get('website')).trim() || null,
                      links: q.data!.links,
                    },
                  });
                  q.reload();
                  setMessage('Teaching profile saved.');
                } catch (err) {
                  setIsError(true);
                  setMessage(
                    err instanceof Error ? err.message : 'Could not save profile.',
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <div className={s.profileGrid}>
                <label>
                  <span>Full name</span>
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    defaultValue={q.data.fullName}
                  />
                </label>
                <label>
                  <span>Headline</span>
                  <input
                    name="headline"
                    maxLength={120}
                    placeholder="e.g. Data Analyst & Product Trainer"
                    defaultValue={q.data.headline ?? ''}
                  />
                </label>
                <label>
                  <span>Website</span>
                  <input
                    name="website"
                    type="url"
                    placeholder="https://yourwebsite.com"
                    defaultValue={q.data.website ?? ''}
                  />
                </label>
              </div>
              <label style={{ display: 'grid', gap: 6, marginTop: 14 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>About you</span>
                <textarea
                  name="bio"
                  rows={4}
                  maxLength={400}
                  placeholder="Share your teaching background and what learners can expect from your courses."
                  defaultValue={q.data.bio ?? ''}
                />
              </label>
              <div className={s.profileActions}>
                <button disabled={busy} className="primary">
                  {busy ? 'Saving…' : 'Save teaching profile'}
                </button>
                {message && (
                  <p
                    className={s.saveNote}
                    style={isError ? { color: 'var(--danger)' } : undefined}
                    role={isError ? 'alert' : 'status'}
                  >
                    {message}
                  </p>
                )}
              </div>
            </form>
          </section>
        </div>
      )}
    </AccountFrame>
  );
}
