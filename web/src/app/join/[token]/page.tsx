import { Suspense } from 'react';
import { PageSpinner } from '@/components/Skeleton';
import { pageMetadata } from '@/lib/metadata';
import { InvitationSignup } from '@/components/InvitationSignup';
// Never put invitation tokens or recipient information in share metadata.
export const metadata = pageMetadata('/join', {
  title: 'Accept your yizelearn invitation',
  description: 'Securely set up your invited yizelearn account.',
  noindex: true,
});
async function Content({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <InvitationSignup token={token} />;
}
export default function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}
