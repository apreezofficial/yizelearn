import {PageSchema} from '@/components/StructuredData';
import {Suspense} from 'react';
import {PageSpinner} from '@/components/Skeleton';
import {pageMetadata} from '@/lib/metadata';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {LiveLegal} from '@/components/LiveLegal';
export const metadata=pageMetadata('/privacy');
export default function Page(){return <><PageSchema path="/privacy"/><SiteNav/><Suspense fallback={<PageSpinner/>}><LiveLegal document="privacy"/></Suspense><Footer/></>}
