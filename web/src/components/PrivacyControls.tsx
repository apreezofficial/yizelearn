'use client';
import {formatDate} from '@/lib/format';
import {apiRequest} from '@/lib/session';
import {useApi} from '@/lib/use-api';
import {useAction} from '@/lib/use-action';
import s from './DashboardPage.module.css';
import ws from './Workspace.module.css';

type Request = {id: string; type: 'data_export' | 'delete_account'; status: 'open' | 'done'; outcome: string | null; requestedAt: string; downloadUrl: string | null};

/** Ask for a copy of your data, or for the account to be deleted. An administrator carries it out. */
export function PrivacyControls() {
  const q = useApi<{data: Request[]}>('/me/privacy-requests');
  const {busy, message, run} = useAction(q.reload);
  const waiting = (type: Request['type']) => q.data?.data.some(r => r.type === type && r.status === 'open');
  const ask = (type: Request['type'], sent: string) => run(() => apiRequest('/me/privacy-requests', {auth: true, method: 'POST', idempotent: true, body: {type}}), sent);
  return (
    <section className={s.profileCard}>
      <h2>Your data</h2>
      <p>Ask for a copy of what we hold about you, or have your account deleted. We answer within 30 days.</p>
      <div className="row-actions">
        <button className={ws.btnCompact} disabled={busy || !q.data || waiting('data_export')} onClick={() => ask('data_export', 'Request sent. We will tell you when your data is ready.')}>Request my data</button>
        <button className={ws.btnCompact} disabled={busy || !q.data || waiting('delete_account')} onClick={() => {
          if (window.confirm('Ask us to delete your account? You will lose your courses and certificates.')) ask('delete_account', 'Request sent. Your account stays open until it is carried out.');
        }}>Delete my account</button>
      </div>
      {message && <p role="status">{message}</p>}
      {q.error && <p role="alert">{q.error}</p>}
      <ul className={ws.lessonList}>
        {q.data?.data.map(r => (
          <li key={r.id}>
            {r.type === 'data_export' ? 'Copy of my data' : 'Account deletion'} · {formatDate(r.requestedAt)} ·{' '}
            {r.status === 'open' ? 'waiting' : r.outcome === 'rejected' ? 'declined (check your email)' : 'done'}
            {r.downloadUrl && <> · <a href={r.downloadUrl} target="_blank" rel="noopener noreferrer">Download</a></>}
          </li>
        ))}
      </ul>
    </section>
  );
}
