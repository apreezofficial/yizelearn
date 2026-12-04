import {PageSchema} from '@/components/StructuredData';
import {pageMetadata} from '@/lib/metadata';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {GuideLibrary} from '@/components/GuideLibrary';
import s from '@/components/PublicPages.module.css';
export const metadata=pageMetadata('/faq');
export default function Page(){return <><PageSchema path="/faq"/><SiteNav/><main className={s.wrap}><header className={s.hero}><small>Help centre</small><h1>Questions, answered.</h1><p>Search the published help articles for learning, payments and account support.</p></header><GuideLibrary/></main><Footer/></>}
