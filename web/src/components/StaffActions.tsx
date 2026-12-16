'use client';
import {formatDateTime, words} from '@/lib/format';
import {useState} from 'react';
import {apiRequest} from '@/lib/session';
import {useAction} from '@/lib/use-action';
import type {Ticket} from '@/lib/api-contract';
import s from './Workspace.module.css';

type Row = Record<string, unknown>;

export type ActionKind = 'refund' | 'privacy' | 'user' | 'certificate' | 'invitation' | 'category' | 'payment';

type Act = {
  label: string;
  url: (row: Row) => string;
  done: string;
  method?: 'POST' | 'PATCH' | 'DELETE';
  show?: (row: Row) => boolean;
  /** Asked before sending: a question to answer, or a yes/no to confirm. */
  ask?: {question: string; body: (answer: string) => unknown};
  confirm?: (row: Row) => string | undefined;
  danger?: boolean;
  idempotent?: boolean;
};

const reason = (question: string) => ({question, body: (answer: string) => ({reason: answer.slice(0, 500)})});
const user = (row: Row, suffix: string) => `/admin/users/${row.id}${suffix}`;

// Every button an administrator has on a record. Ones that need the password again are asked by <StepUpPrompt/>.
const ACTIONS: Record<ActionKind, Act[]> = {
  refund: [
    {label: 'Approve', url: r => `/admin/refunds/${r.id}/approve`, show: r => r.status === 'requested', idempotent: true, done: 'Approved. The money is being returned.'},
    {label: 'Decline', url: r => `/admin/refunds/${r.id}/reject`, show: r => r.status === 'requested', danger: true, ask: reason('Why is this refund declined? The learner will see this.'), done: 'Declined.'},
  ],
  privacy: [
    {label: 'Carry out', url: r => `/admin/privacy-requests/${r.id}/approve`, show: r => r.status === 'open', idempotent: true,
      confirm: r => (r.type === 'delete_account' ? 'Delete this account? Personal details are removed for good. This cannot be undone.' : undefined), done: 'Approved. It will be done in a few minutes.'},
    {label: 'Decline', url: r => `/admin/privacy-requests/${r.id}/reject`, show: r => r.status === 'open', danger: true, ask: reason('Why is this request declined? The person will be emailed this.'), done: 'Declined.'},
  ],
  user: [
    {label: 'Send password reset', url: r => user(r, '/password-reset'), show: r => r.status === 'active', done: 'A password reset email is on its way.'},
    {label: 'Sign out everywhere', url: r => user(r, '/revoke-sessions'), show: r => r.status === 'active', confirm: () => 'Sign this person out on all their devices?', done: 'Signed out everywhere.'},
    {label: 'Suspend account', url: r => user(r, '/suspend'), show: r => r.status === 'active', danger: true, ask: reason('Why is this account being suspended?'), done: 'Suspended.'},
    {label: 'Reactivate account', url: r => user(r, '/unsuspend'), show: r => r.status === 'suspended', done: 'Reactivated.'},
  ],
  certificate: [
    {label: 'Email it again', url: r => `/admin/certificates/${r.id}/resend`, show: r => r.status === 'valid', idempotent: true, done: 'Sent.'},
    {label: 'Revoke certificate', url: r => `/admin/certificates/${r.id}/revoke`, show: r => r.status === 'valid', danger: true, idempotent: true, ask: reason('Why is this certificate being revoked?'), done: 'Revoked.'},
  ],
  invitation: [
    {label: 'Send again', url: r => `/admin/invitations/${r.id}/resend`, show: r => r.status === 'pending' || r.status === 'expired', idempotent: true, done: 'Sent again.'},
    {label: 'Withdraw', url: r => `/admin/invitations/${r.id}/revoke`, show: r => r.status === 'pending', danger: true, confirm: r => `Withdraw the invitation to ${r.email}?`, done: 'Withdrawn.'},
  ],
  category: [
    {label: 'Rename', url: r => `/admin/categories/${r.id}`, method: 'PATCH', ask: {question: 'New name for this category', body: name => ({name: name.slice(0, 60)})}, done: 'Renamed.'},
    {label: 'Delete', url: r => `/admin/categories/${r.id}`, method: 'DELETE', danger: true, confirm: r => `Delete the category “${r.name}”?`, done: 'Deleted.'},
  ],
  payment: [
    {label: 'Refund this payment', url: r => `/admin/payments/${r.id}/refunds`, show: r => r.status === 'succeeded', danger: true, idempotent: true, ask: reason('Why is this payment being refunded?'), done: 'Refund started.'},
  ],
};

export function RecordActions({kind, row, done}: {kind: ActionKind; row: Row; done: () => void}) {
  const {busy, message, run} = useAction(done);
  const acts = ACTIONS[kind].filter(act => !act.show || act.show(row));
  function start(act: Act) {
    let body: unknown;
    if (act.ask) {
      const answer = window.prompt(act.ask.question)?.trim();
      if (!answer) return;
      body = act.ask.body(answer);
    }
    const question = act.confirm?.(row);
    if (question && !window.confirm(question)) return;
    run(() => apiRequest(act.url(row), {auth: true, method: act.method ?? 'POST', body, idempotent: act.idempotent}), act.done);
  }
  return (
    <>
      <div className="row-actions">
        {acts.map(act => <button key={act.label} className={`${s.btnCompact}${act.danger ? ' danger' : ''}`} disabled={busy} onClick={() => start(act)}>{act.label}</button>)}
        {kind === 'user' && row.status === 'active' && (
          <label>
            Role{' '}
            <select value={String(row.role)} disabled={busy} onChange={e => {
              const role = e.target.value;
              if (window.confirm(`Change ${row.fullName}'s role to ${role}?`)) run(() => apiRequest(user(row, ''), {auth: true, method: 'PATCH', body: {role}}), 'Role changed.');
            }}>
              {['learner', 'instructor', 'manager', 'admin'].map(role => <option key={role} value={role}>{words(role)}</option>)}
            </select>
          </label>
        )}
      </div>
      {message && <p role="status">{message}</p>}
    </>
  );
}

export function TicketThread({ticket, reload}: {ticket: Ticket; reload: () => void}) {
  const {busy, message, run} = useAction(reload);
  const [body, setBody] = useState('');
  const [markSolved, setMarkSolved] = useState(false);
  const base = `/admin/support/tickets/${ticket.id}`;
  const solved = ticket.status === 'solved';
  return (
    <>
      <section className={s.panel}>
        <div className={s.sectionHead}>
          <h2>Ticket #{ticket.number} · {solved ? 'Solved' : 'Open'}</h2>
          <button className={s.btnCompact} disabled={busy} onClick={() => run(() => apiRequest(`${base}/${solved ? 'reopen' : 'solve'}`, {auth: true, method: 'POST'}), solved ? 'Reopened.' : 'Marked as solved.')}>
            {solved ? 'Reopen ticket' : 'Mark as solved'}
          </button>
        </div>
        <p>From {ticket.requester.fullName} · {words(ticket.topic)} · {words(ticket.priority)} priority</p>
        {ticket.messages.map(m => (
          <article className="ticket" key={m.id}>
            <strong>{m.author.name}</strong>
            <p style={{whiteSpace: 'pre-wrap'}}>{m.body}</p>
            {m.attachments.map(file => file.downloadUrl && <a key={file.id} href={file.downloadUrl} target="_blank" rel="noopener noreferrer">{file.fileName}</a>)}
            <time dateTime={m.createdAt}>{formatDateTime(m.createdAt)}</time>
          </article>
        ))}
      </section>
      <form
        className="support-form"
        onSubmit={async e => {
          e.preventDefault();
          if (await run(() => apiRequest(`${base}/messages`, {auth: true, method: 'POST', idempotent: true, body: {body: body.trim(), markSolved}}), 'Reply sent.')) setBody('');
        }}
      >
        <label>Your reply<textarea required rows={5} maxLength={5000} value={body} onChange={e => setBody(e.target.value)} /></label>
        <label><input type="checkbox" checked={markSolved} onChange={e => setMarkSolved(e.target.checked)} /> Mark as solved after sending</label>
        <button className="primary" disabled={busy || !body.trim()}>{busy ? 'Sending…' : 'Send reply'}</button>
      </form>
      {message && <p role="status">{message}</p>}
    </>
  );
}
