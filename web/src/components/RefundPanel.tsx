'use client';
import {useState} from 'react';
import {apiRequest} from '@/lib/session';
import {useApi} from '@/lib/use-api';
import {useAction} from '@/lib/use-action';
import {formatMoney} from '@/lib/courses';
import type {Money} from '@/lib/api-contract';
import ws from './Workspace.module.css';

type Item = {orderItemId: string; title: string; eligible: boolean; reason: string | null; windowDays: number; maxWatchedPct: number; watchedPct: number};
type Refund = {id: string; orderItemId: string | null; status: 'requested' | 'approved' | 'processed' | 'rejected'; amount: Money; rejectionReason: string | null; payoutMaxDays: number};

function whyNot(item: Item) {
  if (item.reason === 'window_expired') return `The ${item.windowDays}-day refund window has closed.`;
  if (item.reason === 'watched_over_limit') return `You have watched ${item.watchedPct}% of this course. Refunds are possible up to ${item.maxWatchedPct}%.`;
  if (item.reason === 'certificate_issued') return 'You have earned the certificate for this course, so it can no longer be refunded.';
  if (item.reason === 'not_paid') return 'Nothing was paid for this course.';
  return 'This course cannot be refunded.';
}

function refundState(r: Refund) {
  if (r.status === 'processed') return `${formatMoney(r.amount)} was refunded.`;
  if (r.status === 'approved') return `Approved. ${formatMoney(r.amount)} reaches your account within ${r.payoutMaxDays} days.`;
  if (r.status === 'rejected') return `Your refund request was declined: ${r.rejectionReason ?? 'no reason given'}`;
  return 'Refund requested. We will email you when it is decided.';
}

/** Per course on a paid order: ask for a refund, see where it stands, or read why it is not possible. */
export function RefundPanel({orderId}: {orderId: string}) {
  const eligibility = useApi<{items: Item[]}>(`/me/orders/${orderId}/refund-eligibility`);
  const refunds = useApi<{data: Refund[]}>('/me/refunds?limit=50');
  const {busy, message, run} = useAction(() => { eligibility.reload(); refunds.reload(); });
  const [asking, setAsking] = useState('');
  const [reason, setReason] = useState('');
  if (!eligibility.data || !refunds.data) return eligibility.error ? <p role="alert">{eligibility.error}</p> : null;
  return (
    <section>
      <h3>Refunds</h3>
      {eligibility.data.items.map(item => {
        const refund = refunds.data!.data.find(r => r.orderItemId === item.orderItemId);
        return (
          <div key={item.orderItemId}>
            <p><strong>{item.title}</strong></p>
            {refund && <p>{refundState(refund)}</p>}
            {item.eligible ? (
              asking === item.orderItemId ? (
                <form className="support-form" onSubmit={async e => {
                  e.preventDefault();
                  if (await run(() => apiRequest(`/me/orders/${orderId}/refund-requests`, {auth: true, method: 'POST', idempotent: true, body: {orderItemId: item.orderItemId, reason: reason.trim()}}), 'Your request was sent.')) { setAsking(''); setReason(''); }
                }}>
                  <label>Why do you want a refund?<textarea required maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label>
                  <div className="row-actions">
                    <button className="primary" disabled={busy || !reason.trim()}>{busy ? 'Sending…' : 'Send request'}</button>
                    <button type="button" className={ws.btnCompact} onClick={() => setAsking('')}>Cancel</button>
                  </div>
                </form>
              ) : <button className={ws.btnCompact} onClick={() => setAsking(item.orderItemId)}>Request a refund</button>
            ) : item.reason !== 'already_refunded' && <p>{whyNot(item)}</p>}
          </div>
        );
      })}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
