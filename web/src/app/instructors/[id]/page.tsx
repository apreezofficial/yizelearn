import { Suspense } from 'react';
import { PageSpinner } from '@/components/Skeleton';
import { SiteNav } from '@/components/Nav';
import { Footer } from '@/components/Footer';
import { PublicInstructorPage } from '@/components/PublicInstructorPage';

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicInstructorPage id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: 'var(--cream)' }}>
      <SiteNav />
      <Suspense fallback={<main style={{ flex: 1, padding: 32 }}><PageSpinner /></main>}>
        <Content params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
