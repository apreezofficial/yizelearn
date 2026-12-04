import {pageMetadata} from '@/lib/metadata';
import {GoogleCallback} from '@/components/Auth';

export const metadata = pageMetadata('/auth/callback', {title: 'Signing you in', noindex: true});

export default function GoogleCallbackPage() {
  return <GoogleCallback />;
}
