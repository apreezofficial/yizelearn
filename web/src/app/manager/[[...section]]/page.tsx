import { Suspense } from 'react';
import { PageSpinner } from '@/components/Skeleton';
import { CohortWorkspace } from '@/components/CohortWorkspace';
import { pageMetadata } from '@/lib/metadata';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section = [] } = await params;
  return pageMetadata(
    '/manager' +
      (section.length ? '/' + section.map(encodeURIComponent).join('/') : ''),
    {
      title: section.length
        ? 'Cohort learning workspace'
        : 'Institutional manager workspace',
      description:
        'Manage institutional cohorts, course assignments and learner progress on yizelearn.',
      noindex: true,
    },
  );
}
async function Content({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section = [] } = await params;
  return <CohortWorkspace id={section[0]} />;
}
export default function Page({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}
