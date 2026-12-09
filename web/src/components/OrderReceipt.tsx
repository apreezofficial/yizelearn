'use client';
import {useState} from 'react';
import {apiRequest} from '@/lib/session';
import {useApi} from '@/lib/use-api';
import {formatMoney} from '@/lib/courses';
import type {Money} from '@/lib/api-contract';
import {Logo} from './Logo';
import {WorkspaceIcon} from './WorkspaceIcon';
import s from './OrderReceipt.module.css';
type Receipt = {id:string;orderId:string;number:number;issuedAt:string;total:Money;method:string;cardLast4:string|null;pdfUrl:string|null;emailedAt:string|null};
export function OrderReceipt({orderId,titles}:{orderId:string;titles:string[]}) {
 const q=useApi<Receipt>(`/me/orders/${encodeURIComponent(orderId)}/receipt`);
 const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
 if (!q.data) return <section className={s.loading} aria-live="polite">{q.error?<><p role="alert">{q.error}</p><button onClick={q.reload}>Refresh receipt</button></>:<p>Preparing your receipt…</p>}</section>;
 const receipt=q.data;
 return <section className={s.wrap} aria-label={`Receipt ${receipt.number}`}>
  <article className={s.paper}><header className={s.header}><Logo width={136} height={44} alt="Yizelearn"/><span>PAYMENT RECEIPT</span><b className={s.badge}><WorkspaceIcon kind="check"/>Payment received</b></header>
   <div className={s.body}><p className={s.kicker}>YOUR INVESTMENT IN LEARNING</p><h2>{formatMoney(receipt.total)}</h2><p className={s.lead}>A step forward, worth keeping.</p>
    <dl className={s.details}><div><dt>Receipt number</dt><dd>#{receipt.number}</dd></div><div><dt>Issued</dt><dd>{new Date(receipt.issuedAt).toLocaleString()}</dd></div><div><dt>Payment method</dt><dd>{receipt.method.replaceAll('_',' ')}{receipt.cardLast4?` · •••• ${receipt.cardLast4}`:''}</dd></div></dl>
    {!!titles.length&&<div className={s.courses}><h3>Courses</h3>{titles.map((title,i)=><p key={`${i}-${title}`}>{title}</p>)}</div>}
    <div className={s.total}><span>Total paid</span><strong>{formatMoney(receipt.total)}</strong></div>
    <footer className={s.footer}><strong>Thank you for learning with Yizelearn.</strong><p>yizelearn.com · support@yizelearn.com</p>{receipt.emailedAt&&<p>Emailed {new Date(receipt.emailedAt).toLocaleString()}</p>}</footer>
   </div></article>
  <div className={s.actions}><button onClick={()=>window.print()}>Print / save receipt</button><button disabled={busy||!receipt.pdfUrl} onClick={async()=>{setBusy(true);setError('');try{const fresh=await apiRequest<Receipt>(`/me/orders/${encodeURIComponent(orderId)}/receipt`,{auth:true});if(!fresh.pdfUrl)throw new Error('The official PDF is not ready yet.');const url=new URL(fresh.pdfUrl);if(url.protocol!=='https:')throw new Error('Invalid receipt download URL.');window.location.assign(url.href);}catch(e){setError(e instanceof Error?e.message:'Could not open PDF.');}finally{setBusy(false);}}}>{busy?'Opening…':'Open official PDF'}</button></div>
  {!receipt.pdfUrl&&<p>The official PDF is still being prepared. You can save this receipt using Print.</p>}{error&&<p role="alert">{error}</p>}
 </section>;
}
