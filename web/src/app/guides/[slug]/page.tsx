import {Suspense} from 'react';
import Link from 'next/link';
import {pageMetadata} from '@/lib/metadata';
import {apiGet,isUuid,ApiError} from '@/lib/api';
import type {HelpArticle} from '@/lib/api-contract';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import s from '@/components/PublicPages.module.css';
export const metadata=pageMetadata('/guides',{title:'Learning guide'});
async function Article({params}:{params:Promise<{slug:string}>}){const{slug}=await params;
 if(!isUuid(slug))return <><h1>Guide not found</h1><Link href="/guides">Browse guides →</Link></>;
 const result=await apiGet<HelpArticle>(`/help/articles/${slug}`).then(data=>({data,error:null}),error=>({data:null,error}));
 if(!result.data)return <><h1>{result.error instanceof ApiError&&result.error.status===404?'Guide not found':'Guides are unavailable'}</h1><p>Please try again shortly or contact support.</p><Link href="/guides">All guides →</Link></>;
 const g=result.data;
 return <article className={s.article}><Link href="/guides">← All guides</Link><header className={s.hero}><h1>{g.title}</h1><p>{g.lead}</p><p>{g.readMinutes} min read</p></header>{g.blocks.map((block,i)=>block.type==='heading'?<h2 key={i}>{block.text}</h2>:block.items?<ol key={i}>{block.items.map((text,j)=><li key={j}>{text}</li>)}</ol>:<p key={i}>{block.text}</p>)}<Link href="/contact">Contact support →</Link></article>;}

export default function Page({params}:{params:Promise<{slug:string}>}){return <><SiteNav/><main className={s.wrap}><Suspense fallback={<p>Loading guide…</p>}><Article params={params}/></Suspense></main><Footer/></>}
