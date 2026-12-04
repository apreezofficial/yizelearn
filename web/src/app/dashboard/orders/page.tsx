import {LiveOrders} from '@/components/LiveCommerce';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/dashboard/orders',{title:'Orders',noindex:true});
export default function Page(){return <LiveOrders/>}
