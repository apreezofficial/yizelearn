import {Suspense} from 'react';
import {PageSpinner} from '@/components/Skeleton';
import {EnrollmentCourse} from '@/components/LiveLearning';
import {privateMetadata} from '@/lib/private-metadata';
export function generateMetadata({params}: {params: Promise<{id: string}>}) {return privateMetadata(params, '/dashboard/courses/[id]');}
async function Content({params}:{params:Promise<{id:string}>}){const{id}=await params;return <EnrollmentCourse id={id}/>;}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<PageSpinner/>}><Content params={params}/></Suspense>}
