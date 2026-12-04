import {LiveWishlist} from '@/components/LiveCommerce';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/dashboard/wishlist', {noindex: true});
export default function Page(){return <LiveWishlist/>}
