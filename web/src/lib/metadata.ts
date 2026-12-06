import type { Metadata } from 'next';
import {learningPath, learningTopics} from './learning-topics';
import pages from './page-info.json';
import snapshots from './og-snapshots.json';

// Search and sharing always identify the public domain, including on Vercel previews.
export const siteUrl = new URL('https://yizelearn.com');
export const pageInfo = {...pages, ...Object.fromEntries(learningTopics.map(topic => [learningPath(topic.slug), {title: topic.title, description: topic.description}]))} as Record<
  string,
  { title: string; description: string }
>;
const images = snapshots as Record<string, string>;
export const absoluteUrl = (path: string) => new URL(path, siteUrl).href;
export const generatedImage = (path: string) =>
  `/og/image?path=${encodeURIComponent(path)}`;

export function pageMetadata(
  path: string,
  override: {
    title?: string;
    description?: string;
    imagePath?: string;
    noindex?: boolean;
    imageAlt?: string;
  } = {},
): Metadata {
  const entry = pageInfo[path] ?? {
    title: 'Learning on yizelearn',
    description:
      'Explore practical learning and manage your courses on yizelearn.',
  };
  const title = override.title ?? entry.title;
  const description = override.description ?? entry.description;
  const privatePage =
    override.noindex ??
    (/^\/(dashboard|instructor|admin|manager|lessons)(\/|$)/.test(path) ||
      [
        '/login',
        '/signup',
        '/auth/callback', '/join',
        '/certificates/preview',
        '/checkout',
      ].includes(path));
  const image = absoluteUrl(
    override.imagePath ?? images[path] ?? generatedImage(path),
  );
  const socialTitle = `${title} · yizelearn`;
  const alt =
    override.imageAlt ??
    (path === '/'
      ? 'yizelearn — practical skills for your next chapter'
      : `${title} — yizelearn`);
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(path) },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: 'yizelearn',
      title: socialTitle,
      description,
      url: absoluteUrl(path),
      images: [{ url: image, width: 1200, height: 630, alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [{ url: image, alt }],
    },
    robots: privatePage
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        },
  };
}
