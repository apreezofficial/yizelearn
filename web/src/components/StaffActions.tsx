'use client';
import {useState} from 'react';
import {apiRequest} from '@/lib/session';
import {useAction} from '@/lib/use-action';
import type {Ticket} from '@/lib/api-contract';
import s from './Workspace.module.css';

type Row = Record<string, unknown>;

export function RefundActions({row, done}: {row: Row; done: () => void}) {
  const {busy, message, run} = useAction(done);
  if (row.status !== 'requested') return null;
  const base = `/admin/refunds/${row.id}`;
  return (
    <>
      <div className="row-actions">
        <button className={s.btnCompact} disabled={busy} onClick={() => run(() => apiRequest(`${base}/approve`, {auth: true, method: 'POST', idempotent: true}), 'Approved. The money is being returned.')}>Approve</button>
        <button className={s.btnCompact} disabled={busy} onClick={() => {
          const reason = window.prompt('Why is this refund declined? The learner will see this.')?.trim();
          if (reason) run(() => apiRequest(`${base}/reject`, {auth: true, method: 'POST', body: {reason: reason.slice(0, 500)}}), 'Declined.');
        }}>Decline</button>
      </div>
      {message && <p role="status">{message}</p>}
    </>
  );
}

export function PrivacyActions({row, done}: {row: Row; done: () => void}) {
  const {busy, message, run} = useAction(done);
  if (row.status !== 'open') return null;
  const base = `/admin/privacy-requests/${row.id}`;
  const remove = row.type === 'delete_account';
  return (
    <>
      <div className="row-actions">
        <button className={s.btnCompact} disabled={busy} onClick={() => {
          if (remove && !window.confirm('Delete this account? Personal details are removed for good. This cannot be undone.')) return;
          run(() => apiRequest(`${base}/approve`, {auth: true, method: 'POST', idempotent: true}), 'Approved. It will be done in a few minutes.');
        }}>{remove ? 'Delete account' : 'Prepare data'}</button>
        <button className={s.btnCompact} disabled={busy} onClick={() => {
          const reason = window.prompt('Why is this request declined? The person will be emailed this.')?.trim();
          if (reason) run(() => apiRequest(`${base}/reject`, {auth: true, method: 'POST', body: {reason: reason.slice(0, 500)}}), 'Declined.');
        }}>Decline</button>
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
        <p>From {ticket.requester.fullName} · {ticket.topic.replaceAll('_', ' ')} · {ticket.priority} priority</p>
        {ticket.messages.map(m => (
          <article className="ticket" key={m.id}>
            <strong>{m.author.name}</strong>
            <p style={{whiteSpace: 'pre-wrap'}}>{m.body}</p>
            {m.attachments.map(file => file.downloadUrl && <a key={file.id} href={file.downloadUrl} target="_blank" rel="noopener noreferrer">{file.fileName}</a>)}
            <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString()}</time>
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
