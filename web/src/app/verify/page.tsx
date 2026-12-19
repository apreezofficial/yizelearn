import {PageSchema} from '@/components/StructuredData';
import {pageMetadata} from '@/lib/metadata';
import {Suspense} from 'react';
import {PageSpinner} from '@/components/Skeleton';
import {redirect} from 'next/navigation';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {CertificateLookup} from '@/components/CertificatePublic';
import s from '@/components/PublicPages.module.css';
async function Lookup({searchParams}:{searchParams:Promise<{code?:string}>}){const{code}=await searchParams;if(code?.trim())redirect('/verify/'+encodeURIComponent(code.trim().toUpperCase()));return <CertificateLookup/>}
export default function Page({searchParams}:{searchParams:Promise<{code?:string}>}){return <><PageSchema path="/verify"/><SiteNav/><main className={s.wrap}><Suspense fallback={<PageSpinner/>}><Lookup searchParams={searchParams}/></Suspense></main><Footer/></>}

export const metadata = pageMetadata("/verify");
