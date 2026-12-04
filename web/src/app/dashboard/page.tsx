import {pageMetadata} from '@/lib/metadata';
import {LiveHome} from '@/components/LiveDashboard';
export const metadata = pageMetadata('/dashboard');
export default function Page() {return <LiveHome/>;}
