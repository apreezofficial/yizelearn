import {JsonLd, PageSchema} from '@/components/StructuredData';
import {absoluteUrl, pageMetadata} from '@/lib/metadata';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {Suspense} from 'react';
import {OfferBar, SiteNav} from '@/components/Chrome';
import {CoursePage} from '@/components/CoursePage';
import {Footer} from '@/components/Footer';
import {getCourseView} from '@/lib/catalog';

export async function generateMetadata({params}: {params: Promise<{id: string}>}): Promise<Metadata> {
  const view = await getCourseView((await params).id);
  if (!view) notFound();
  return pageMetadata(`/courses/${view.course.id}`, {title: view.course.title, description: view.detail.sub || `Explore ${view.course.topic} with a practical course on yizelearn.`});
}

async function Course({params}: {params: Promise<{id: string}>}) {
  const view = await getCourseView((await params).id);
  if (!view) notFound();
  return <><PageSchema path={`/courses/${view.course.id}`} title={view.course.title} description={view.detail.sub}/><JsonLd data={{'@context':'https://schema.org','@type':'Course','@id':absoluteUrl(`/courses/${view.course.id}#course`),name:view.course.title,description:view.detail.sub || `Explore ${view.course.topic} with yizelearn.`,url:absoluteUrl(`/courses/${view.course.id}`),provider:{'@id':absoluteUrl('/#organization')},...(view.course.thumbnailUrl?{image:view.course.thumbnailUrl}:{})}}/><CoursePage course={view.course} detail={view.detail} more={view.more} /></>;
}

export default function Page({params}: {params: Promise<{id: string}>}) {
  return <>
    <OfferBar />
    <SiteNav />
    <Suspense fallback={<div style={{minHeight: '80vh'}} />}><Course params={params} /></Suspense>
    <Footer />
  </>;
}
