import {LiveCertificates} from '@/components/LiveCommerce';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/dashboard/certificates', {noindex: true});
export default function Page(){return <LiveCertificates/>}
