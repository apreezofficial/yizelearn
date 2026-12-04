import {Suspense} from 'react';
import {EnrollmentCourse} from '@/components/LiveLearning';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/dashboard',{title:'Learning on yizelearn',noindex:true});
async function Content({params}:{params:Promise<{id:string}>}){const{id}=await params;return <EnrollmentCourse id={id}/>;}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<p>Loading…</p>}><Content params={params}/></Suspense>}
