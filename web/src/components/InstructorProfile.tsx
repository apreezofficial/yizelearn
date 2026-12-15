'use client';
import Link from 'next/link';
import { useState } from 'react';
import { apiRequest, useSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';
import type { InstructorProfile as Profile } from '@/lib/api-contract';
import { AccountFrame, ApiState } from './AccountFrame';
import ws from './Workspace.module.css';
export function InstructorProfile() {
  const session = useSession();
  const q = useApi<Profile>(
    session?.user.role === 'instructor' ? '/me/instructor-profile' : null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <AccountFrame area="instructor" title="Your teaching profile">
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          {session?.user.id && (
            <div style={{ marginBottom: 18 }}>
              <Link
                className={ws.btnLink}
                href={`/instructors/${encodeURIComponent(session.user.id)}`}
              >
                View my public instructor profile ↗
              </Link>
            </div>
          )}
          <form
          key={q.data.updatedAt}
          className="support-form"
          onSubmit={async e => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setMessage('');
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
            } catch (e) {
              setMessage(
                e instanceof Error ? e.message : 'Could not save profile.',
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>Introduce yourself to learners</h2>
          <label>
            Full name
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
            Headline
            <input
              name="headline"
              maxLength={120}
              defaultValue={q.data.headline ?? ''}
            />
          </label>
          <label>
            About you
            <textarea
              name="bio"
              rows={5}
              maxLength={400}
              defaultValue={q.data.bio ?? ''}
            />
          </label>
          <label>
            Website
            <input
              name="website"
              type="url"
              defaultValue={q.data.website ?? ''}
            />
          </label>
          <button disabled={busy}>Save teaching profile</button>
          {message && <p role="status">{message}</p>}
        </form>
        </>
      )}
    </AccountFrame>
  );
}
