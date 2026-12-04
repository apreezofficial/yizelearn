import {Suspense} from 'react';
import Link from 'next/link';
import {pageMetadata} from '@/lib/metadata';
import {apiGet, ApiError} from '@/lib/api';
import type {CertificateVerification} from '@/lib/api-contract';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {CertificatePublic} from '@/components/CertificatePublic';
import s from '@/components/PublicPages.module.css';
async function Detail({params}:{params:Promise<{code:string}>}) {
 const {code:raw}=await params;const code=raw.trim().toUpperCase();
 if(!/^CERT-[0-9]{4,}$/.test(code))return <><h1>Check the certificate number</h1><p>Enter the full number beginning with CERT-.</p><Link href="/verify">Try again →</Link></>;
 const result=await apiGet<CertificateVerification>(`/certificates/verify/${encodeURIComponent(code)}`).then(data=>({data,error:null}),error=>({data:null,error}));
 if(!result.data)return <><h1>{result.error instanceof ApiError&&result.error.status===404?'Certificate not found':'Verification is unavailable'}</h1><p>{result.error instanceof ApiError&&result.error.status===404?'No certificate matches this number. Check the number and try again.':'We could not check this certificate right now. Please try again shortly.'}</p><Link href="/verify">Try another certificate →</Link></>;
 return <CertificatePublic certificate={result.data}/>;
}
export async function generateMetadata({params}: {params: Promise<{code:string}>}) {
 const {code}=await params;
 const safe=code.toUpperCase().slice(0,100);
 return pageMetadata(`/verify/${encodeURIComponent(safe)}`,{title:`Certificate verification · ${safe}`,description:'Check the status, recipient and course details of a yizelearn certificate.',noindex:true});
}
export default function Page({params}:{params:Promise<{code:string}>}){return <><SiteNav/><main className={s.wrap}><Suspense fallback={<p>Verifying certificate…</p>}><Detail params={params}/></Suspense></main><Footer/></>}
