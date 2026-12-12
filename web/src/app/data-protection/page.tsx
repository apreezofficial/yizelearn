import {PageSchema} from '@/components/StructuredData';
import {pageMetadata} from '@/lib/metadata';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {LegalPage} from '@/components/Legal';
import {dataProtection} from '@/lib/legal';
export const metadata=pageMetadata('/data-protection');
export default function Page(){return <><PageSchema path="/data-protection"/><SiteNav/><LegalPage doc={dataProtection}/><Footer/></>}
