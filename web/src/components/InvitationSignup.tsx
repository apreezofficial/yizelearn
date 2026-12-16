'use client';
import {formatDate} from '@/lib/format';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApi } from '@/lib/use-api';
import { acceptInvitation, mfaVerify } from '@/lib/session';
import { landingForRole } from '@/lib/workspaces';
import type { InvitationPreview } from '@/lib/api-contract';
import { Logo } from './Logo';
import { ApiState } from './AccountFrame';
import s from './Auth.module.css';
export function InvitationSignup({ token }: { token: string }) {
  const q = useApi<InvitationPreview>(
    token.length < 2048
      ? `/auth/invitations/${encodeURIComponent(token)}`
      : null,
    false,
  );
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState('');
  return (
    <main className={s.page}>
      <div className={s.card}>
        <Link href="/" className={s.logo}>
          <Logo alt="yizelearn" width={132} height={41} />
        </Link>
        {!q.data ? (
          <ApiState
            {...q}
            error={
              q.error ??
              (token.length >= 2048 ? 'This invitation is invalid.' : undefined)
            }
          />
        ) : (
          <form
            className="support-form"
            onSubmit={async e => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setBusy(true);
              setError('');
              try {
                const result = challenge
                  ? await mfaVerify(challenge, String(f.get('code')))
                  : await acceptInvitation(token, {
                      fullName: String(f.get('name')).trim(),
                      ...(!q.data!.ssoAvailable
                        ? { password: String(f.get('password')) }
                        : {}),
                    });
                if (result.status === 'mfa_required')
                  setChallenge(result.challengeToken);
                else router.replace(landingForRole(result.user.role));
              } catch (e) {
                setError(
                  e instanceof Error
                    ? e.message
                    : 'Unable to accept this invitation.',
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <h1>
              {challenge
                ? 'One more security check'
                : `Your ${
                    q.data.role === 'learner'
                      ? 'student'
                      : q.data.role === 'manager'
                      ? 'institutional manager'
                      : q.data.role
                  } account`}
            </h1>
            <p className={s.sub}>
              You have been invited by {q.data.invitedByName} to join yizelearn
              as {q.data.email}.
            </p>
            {q.data.message && <p>{q.data.message}</p>}
            {challenge ? (
              <label>
                Authenticator code
                <input
                  name="code"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                />
              </label>
            ) : (
              <>
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                  />
                </label>
                {!q.data.ssoAvailable && (
                  <label>
                    Choose a password
                    <input
                      name="password"
                      type="password"
                      required
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                    />
                  </label>
                )}
                <label className={s.terms}>
                  <input name="terms" type="checkbox" required />
                  <span>
                    I agree to the <Link href="/terms">Terms</Link> and{' '}
                    <Link href="/privacy">Privacy Policy</Link>.
                  </span>
                </label>
              </>
            )}
            <button disabled={busy}>
              {busy
                ? 'Setting up…'
                : challenge
                ? 'Verify and continue'
                : 'Accept invitation and continue'}
            </button>
            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}
            <p className={s.legal}>
              Invitation expires{' '}
              {formatDate(q.data.expiresAt)}.
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
