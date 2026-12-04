'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useApi,usePagedApi} from '@/lib/use-api';
import type {HelpArticleSummary, HelpCategoryPage} from '@/lib/api-contract';
import {ApiState,MoreResults} from './AccountFrame';
import s from './PublicPages.module.css';
export function GuideLibrary(){const[query,setQuery]=useState('');const[category,setCategory]=useState('');const cats=useApi<HelpCategoryPage>('/help/categories?limit=100',false);const q=usePagedApi<HelpArticleSummary>(`/help/articles?limit=20${query.trim()?'&q='+encodeURIComponent(query.trim()):''}${category?'&categoryId='+encodeURIComponent(category):''}`,false);return <><div className={s.filters}><button aria-pressed={!category} onClick={()=>setCategory('')}>All guides</button>{cats.data?.data.map(c=><button key={c.id} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}>{c.name}</button>)}<input aria-label="Search guides" placeholder="Search guides…" value={query} maxLength={100} onChange={e=>setQuery(e.target.value)}/></div>{!q.data?<ApiState {...q}/>:<><div className={s.grid}>{q.items.map(g=><Link className={s.card} key={g.id} href={'/guides/'+g.id}><span className={s.tag}>{g.category.name}</span><h2>{g.title}</h2><span>{g.readMinutes} min read · Read guide ↗</span></Link>)}</div>{!q.items.length&&<p className={s.empty}>No guides found.</p>}<MoreResults {...q}/></>}</>}
