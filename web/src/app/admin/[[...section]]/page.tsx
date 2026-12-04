import {Suspense} from 'react';
import {StaffWorkspace} from '@/components/StaffWorkspace';
import {pageMetadata} from '@/lib/metadata';
export const metadata = pageMetadata('/admin', {
  title: 'Admin workspace',
  description: 'Your yizelearn admin workspace.',
  noindex: true,
});
async function Content({params}: {params: Promise<{section?: string[]}>}) {
  const {section} = await params;
  return <StaffWorkspace area="admin" segments={section} />;
}
export default function Page({
  params,
}: {
  params: Promise<{section?: string[]}>;
}) {
  return (
    <Suspense fallback={<p>Loading workspace…</p>}>
      <Content params={params} />
    </Suspense>
  );
}
