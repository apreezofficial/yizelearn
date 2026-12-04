import {PageSchema} from '@/components/StructuredData';
import Link from 'next/link';
import {pageMetadata} from '@/lib/metadata';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import s from '@/components/PublicPages.module.css';
export const metadata=pageMetadata('/business');
export default function Page(){return <><PageSchema path="/business"/><SiteNav/><main className={s.wrap}><section className={s.hero}><small>Learning for your team</small><h1>Build useful skills.<br/>Grow together.</h1><p>Explore published courses for your team and talk to us about your learning needs.</p><div className={s.actions}><Link className={s.button} href="/courses">Browse courses</Link><Link className={s.button} href="/contact">Talk to us</Link></div></section></main><Footer/></>}
