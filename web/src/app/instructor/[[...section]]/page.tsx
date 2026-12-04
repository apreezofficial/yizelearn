import {Suspense} from 'react';
import {StaffWorkspace} from '@/components/StaffWorkspace';
import {pageMetadata} from '@/lib/metadata';
export const metadata = pageMetadata('/instructor', {
  title: 'Instructor workspace',
  description: 'Your yizelearn instructor workspace.',
  noindex: true,
});
async function Content({params}: {params: Promise<{section?: string[]}>}) {
  const {section} = await params;
  return <StaffWorkspace area="instructor" segments={section} />;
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
