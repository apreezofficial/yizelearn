import {PageSchema} from '@/components/StructuredData';
import {pageMetadata} from '@/lib/metadata';
import {SiteNav} from '@/components/Chrome';import {Footer} from '@/components/Footer';import {GuideLibrary} from '@/components/GuideLibrary';import s from '@/components/PublicPages.module.css';export default function Guides(){return <><PageSchema path="/guides"/><SiteNav/><main className={s.wrap}><GuideLibrary/></main><Footer/></>}

export const metadata = pageMetadata("/guides");
