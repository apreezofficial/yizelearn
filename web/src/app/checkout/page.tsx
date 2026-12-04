import {Checkout} from '@/components/LiveCommerce';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/checkout',{title:'Your cart',noindex:true});
export default function Page(){return <Checkout/>}
