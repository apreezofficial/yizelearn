import {cacheLife} from 'next/cache';
import sanitizeHtml from 'sanitize-html';
import {apiGet} from '@/lib/api';
import type {LegalDocument} from '@/lib/api-contract';
import s from './PublicPages.module.css';
export async function LiveLegal({document}: {document:'terms'|'privacy'}) {
 'use cache';cacheLife('minutes');
 const doc=await apiGet<LegalDocument>(`/legal/${document}`).catch(()=>null);
 if(!doc || /placeholder|for testing|final (terms|policy) will/i.test(doc.html))return <main className={s.wrap}><h1>{document==='terms'?'Terms of service':'Privacy policy'}</h1><p role="alert">This document is unavailable right now. Please try again later.</p></main>;
 const html=sanitizeHtml(doc.html,{allowedTags:['h1','h2','h3','h4','p','ul','ol','li','strong','em','a','br','blockquote','table','thead','tbody','tr','th','td'],allowedAttributes:{a:['href','title']},allowedSchemes:['https','http','mailto']});
 return <article className={`${s.wrap} ${s.article}`}><p>Version {doc.version} · Effective {new Date(doc.effectiveAt).toLocaleDateString()}</p><div dangerouslySetInnerHTML={{__html:html}}/></article>;
}
