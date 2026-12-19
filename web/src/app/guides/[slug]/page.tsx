import {GoBack, GoRight} from '@/components/Glyph';
import {Suspense} from 'react';
import {PageSpinner} from '@/components/Skeleton';
import Link from 'next/link';
import {pageMetadata} from '@/lib/metadata';
import {getGuide} from '@/lib/seo-content';
import {notFound} from 'next/navigation';
import {PageSchema, JsonLd} from '@/components/StructuredData';
import {absoluteUrl} from '@/lib/metadata';

import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import s from '@/components/PublicPages.module.css';
export async function generateMetadata({params}: {params: Promise<{slug:string}>}) {
 const {slug}=await params;
 const result=await getGuide(slug).then(guide=>({guide,failed:false}),()=>({guide:null,failed:true}));
 if(!result.failed&&!result.guide)notFound();
 const guide=result.guide;
 return pageMetadata(`/guides/${encodeURIComponent(slug)}`,guide ? {title:guide.title,description:guide.lead ?? `Read ${guide.title} in the yizelearn help centre.`} : {title:'Guide unavailable',description:'This learning guide could not be found or is temporarily unavailable.',noindex:true});
}
async function Article({params}:{params:Promise<{slug:string}>}){const{slug}=await params;
 const result=await getGuide(slug).then(data=>({data,error:null}),error=>({data:null,error}));
 if(!result.error&&!result.data)notFound();
 if(!result.data)return <><h1>Guides are unavailable</h1><p>Please try again shortly or contact support.</p><Link href="/guides">All guides<GoRight /></Link></>;
 const g=result.data;
 return <article className={s.article}><PageSchema path={`/guides/${g.id}`} title={g.title} description={g.lead ?? undefined}/><JsonLd data={{'@context':'https://schema.org','@type':'Article',headline:g.title,description:g.lead ?? `Read ${g.title} in the yizelearn help centre.`,url:absoluteUrl(`/guides/${g.id}`),publisher:{'@id':absoluteUrl('/#organization')},mainEntityOfPage:absoluteUrl(`/guides/${g.id}`)}}/><Link href="/guides"><GoBack />All guides</Link><header className={s.hero}><h1>{g.title}</h1><p>{g.lead}</p><p>{g.readMinutes} min read</p></header>{g.blocks.map((block,i)=>block.type==='heading'?<h2 key={i}>{block.text}</h2>:block.items?<ol key={i}>{block.items.map((text,j)=><li key={j}>{text}</li>)}</ol>:<p key={i}>{block.text}</p>)}<Link href="/contact">Contact support<GoRight /></Link></article>;}

export default function Page({params}:{params:Promise<{slug:string}>}){return <><SiteNav/><main className={s.wrap}><Suspense fallback={<PageSpinner/>}><Article params={params}/></Suspense></main><Footer/></>}
