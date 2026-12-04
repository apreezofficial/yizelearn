import {pageMetadata} from '@/lib/metadata';
import {Suspense} from 'react';
import Link from 'next/link';
import {SiteNav} from '@/components/Chrome';
import {Hero} from '@/components/Hero';
import {HomeCourses} from '@/components/HomeCourses';
import {Footer} from '@/components/Footer';
import s from '@/components/PublicPages.module.css';
export const metadata = pageMetadata('/');
export default function Home(){return <><SiteNav/><Hero/><main className={s.wrap}><section id="courses"><h2>Find your next course</h2><p>Explore the latest published courses.</p><Suspense fallback={<p>Loading courses…</p>}><HomeCourses/></Suspense></section><section id="how-it-works" className={s.faq}><h2>Make room for your next skill</h2><div className={s.grid}>{[['Choose your course','Read the course description and curriculum to find the right fit.'],['Learn and practise','Work through the lessons and activities at your own pace.'],['Track your progress','Return to your account to see your courses and learning progress.']].map(([title,text])=><div className={s.card} key={title}><h3>{title}</h3><p>{text}</p></div>)}</div><p><Link href="/guides">Learning guides →</Link></p></section></main><Footer/></>}
