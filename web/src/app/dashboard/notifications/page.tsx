import {pageMetadata} from '@/lib/metadata';
import {LiveNotifications} from '@/components/LiveDashboard';
export const metadata = pageMetadata('/dashboard/notifications');
export default function Page() {return <LiveNotifications/>;}
