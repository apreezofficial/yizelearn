import {formatDate} from '@/lib/format';
import {cacheLife} from 'next/cache';
import sanitizeHtml from 'sanitize-html';
import {apiGet} from '@/lib/api';
import type {LegalDocument} from '@/lib/api-contract';
import s from './PublicPages.module.css';
import {LegalPage} from '@/components/Legal';
import {terms, privacy} from '@/lib/legal';
export async function LiveLegal({document}: {document:'terms'|'privacy'}) {
 'use cache';cacheLife('minutes');
 const doc=await apiGet<LegalDocument>(`/legal/${document}`).catch(()=>null);
 // The API copy is placeholder wording until the approved text is published, so show our approved draft instead.
 if(!doc || /placeholder|for testing|final (terms|policy) will/i.test(doc.html))return <LegalPage doc={document==='terms'?terms:privacy}/>;
 const html=sanitizeHtml(doc.html,{allowedTags:['h1','h2','h3','h4','p','ul','ol','li','strong','em','a','br','blockquote','table','thead','tbody','tr','th','td'],allowedAttributes:{a:['href','title']},allowedSchemes:['https','http','mailto']});
 return <article className={`${s.wrap} ${s.article}`}><p>Version {doc.version} · Effective {formatDate(doc.effectiveAt)}</p><div dangerouslySetInnerHTML={{__html:html}}/></article>;
}
