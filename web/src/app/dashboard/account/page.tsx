import {pageMetadata} from '@/lib/metadata';
import {LiveProfile} from '@/components/LiveDashboard';
export const metadata = pageMetadata('/dashboard/account');
export default function Page() {return <LiveProfile/>;}
