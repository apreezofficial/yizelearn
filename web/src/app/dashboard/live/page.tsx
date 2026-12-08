import {LearnerLive} from '@/components/LiveClasses';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/dashboard/live', {noindex: true});
export default function Page(){return <LearnerLive/>}
