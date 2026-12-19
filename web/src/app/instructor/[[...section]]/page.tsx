import {Suspense} from 'react';
import {PageSpinner} from '@/components/Skeleton';
import {StaffWorkspace} from '@/components/StaffWorkspace';
import {pageInfo, pageMetadata} from '@/lib/metadata';
export async function generateMetadata({params}: {params: Promise<{section?: string[]}>}) {
  const {section = []} = await params;
  const path = '/instructor' + (section.length ? '/' + section.map(encodeURIComponent).join('/') : '');
  const exact = pageInfo[path];
  const parent = Object.keys(pageInfo).filter(key => key.startsWith('/instructor/') && path.startsWith(key + '/')).sort((a,b) => b.length-a.length)[0];
  const entry = exact ?? (parent ? {title: pageInfo[parent].title.replace(' |', ' details |'), description: pageInfo[parent].description} : pageInfo['/instructor']);
  return pageMetadata(path, {...entry, noindex: true});
}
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
    <Suspense fallback={<PageSpinner/>}>
      <Content params={params} />
    </Suspense>
  );
}
