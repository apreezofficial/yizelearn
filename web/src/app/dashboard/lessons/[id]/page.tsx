import {Suspense} from 'react';
import {LessonPlayer} from '@/components/LiveLearning';
import {privateMetadata} from '@/lib/private-metadata';
export function generateMetadata({params}: {params: Promise<{id: string}>}) {return privateMetadata(params, '/dashboard/lessons/[id]');}
async function Content({params}:{params:Promise<{id:string}>}){const{id}=await params;return <LessonPlayer id={id}/>;}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<p>Loading…</p>}><Content params={params}/></Suspense>}
