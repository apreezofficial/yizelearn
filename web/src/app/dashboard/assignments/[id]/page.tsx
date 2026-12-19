import {Suspense} from 'react';
import {PageSpinner} from '@/components/Skeleton';
import {LiveAssignment} from '@/components/LiveAssessment';
import {privateMetadata} from '@/lib/private-metadata';
export function generateMetadata({params}: {params: Promise<{id: string}>}) {return privateMetadata(params, '/dashboard/assignments/[id]');}
async function Content({params}:{params:Promise<{id:string}>}){const{id}=await params;return <LiveAssignment id={id}/>}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<PageSpinner/>}><Content params={params}/></Suspense>}
