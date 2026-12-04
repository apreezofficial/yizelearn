import {pageMetadata} from '@/lib/metadata';
import {LiveEnrollments} from '@/components/LiveDashboard';
export const metadata = pageMetadata('/dashboard/courses');
export default function Page() {return <LiveEnrollments/>;}
