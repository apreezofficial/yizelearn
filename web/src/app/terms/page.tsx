import {PageSchema} from '@/components/StructuredData';
import {Suspense} from 'react';
import {pageMetadata} from '@/lib/metadata';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {LiveLegal} from '@/components/LiveLegal';
export const metadata=pageMetadata('/terms');
export default function Page(){return <><PageSchema path="/terms"/><SiteNav/><Suspense fallback={<p>Loading document…</p>}><LiveLegal document="terms"/></Suspense><Footer/></>}
