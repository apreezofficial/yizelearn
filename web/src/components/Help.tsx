'use client';
import {GoRight} from '@/components/Glyph';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useState,useEffect} from 'react';
import {useApi} from '@/lib/use-api';
import type {HelpArticleSummaryPage} from '@/lib/api-contract';
import s from './Help.module.css';
export function Help(){const path=usePathname();const[open,setOpen]=useState(false);const[text,setText]=useState('');const q=useApi<HelpArticleSummaryPage>(open?`/help/articles?limit=6${text.trim()?'&q='+encodeURIComponent(text.trim()):'&popular=true'}`:null,false);
 useEffect(()=>{const show=()=>setOpen(true);window.addEventListener('yz-help-open',show);return()=>window.removeEventListener('yz-help-open',show)},[]);
 if(path==='/checkout')return null;
 return <div className={s.root}>{open&&<section className={s.panel} role="dialog" aria-label="Help centre"><div className={s.head}><strong>Help centre</strong><button onClick={()=>setOpen(false)} aria-label="Close help">×</button></div><div className={s.body}><label>Search help<input value={text} onChange={e=>setText(e.target.value)} maxLength={100} placeholder="Courses, payments, certificates…"/></label>{q.loading&&<p>Searching…</p>}{q.error&&<p role="alert">Help articles are unavailable right now. <Link href="/contact">Contact support</Link>.</p>}{q.data?.data.map(a=><p key={a.id}><Link href={`/guides/${a.id}`}>{a.title}<GoRight /></Link></p>)}{q.data&&!q.data.data.length&&<p>No matching articles. <Link href="/contact">Contact support</Link>.</p>}</div></section>}<button className={s.fab} onClick={()=>setOpen(v=>!v)} aria-label={open?'Close help':'Need help?'} aria-expanded={open}><span className={s.orbSmall} aria-hidden="true"/><span className={s.fabLabel}>Need help?</span></button></div>;
}
