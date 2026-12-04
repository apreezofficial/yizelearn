import {PageSchema} from '@/components/StructuredData';
import Link from 'next/link';
import {pageMetadata} from '@/lib/metadata';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import s from '@/components/PublicPages.module.css';
export const metadata=pageMetadata('/teach');
export default function Page(){return <><PageSchema path="/teach"/><SiteNav/><main className={s.wrap}><header className={s.hero}><small>Share what you know</small><h1>Teach a skill.<br/>Help someone grow.</h1><p>Have practical experience to share? Explore the steps to setting up your teaching profile and creating your first course.</p><Link className={s.button} href="/teach/start">Start teaching →</Link></header><div className={s.grid}>{[['Plan a clear outcome','Focus your course on something a learner can practise and use.'],['Build focused lessons','Break your subject into manageable topics with examples and activities.'],['Support your learners','Help learners understand the material and make meaningful progress.']].map(([title,text])=><section className={s.card} key={title}><h2>{title}</h2><p>{text}</p></section>)}</div></main><Footer/></>}
