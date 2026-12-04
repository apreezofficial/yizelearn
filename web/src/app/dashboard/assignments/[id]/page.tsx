import {Suspense} from 'react';
import {LiveAssignment} from '@/components/LiveAssessment';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/dashboard',{title:'Course assessment',noindex:true});
async function Content({params}:{params:Promise<{id:string}>}){const{id}=await params;return <LiveAssignment id={id}/>}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<p>Loading…</p>}><Content params={params}/></Suspense>}
