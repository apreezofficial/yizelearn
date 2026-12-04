import {PageSchema} from '@/components/StructuredData';
import {pageMetadata} from '@/lib/metadata';
import {Suspense} from 'react';
import {OfferBar, SiteNav} from '@/components/Chrome';
import {Catalog} from '@/components/Catalog';
import {Footer} from '@/components/Footer';
import {getCatalog} from '@/lib/catalog';

export const metadata = pageMetadata("/courses");

async function Courses() {
  const {courses, categories, error} = await getCatalog();
  if (error) return <main className="contact"><h1>Courses are unavailable</h1><p role="alert">We could not load the catalogue. Please try again shortly.</p></main>;
  return <Catalog courses={courses} categories={categories} />;
}

export default function CoursesPage() {
  return <>
    <OfferBar />
    <PageSchema path="/courses"/><SiteNav />
    <Suspense fallback={<div style={{minHeight: '70vh'}} />}><Courses /></Suspense>
    <Footer />
  </>;
}
