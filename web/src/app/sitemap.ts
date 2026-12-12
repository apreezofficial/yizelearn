import {learningPath, learningTopics} from '@/lib/learning-topics';
import type {MetadataRoute} from 'next';
import {cacheLife} from 'next/cache';
import {getCatalog} from '@/lib/catalog';
import {apiGetAll} from '@/lib/api';
import type {HelpArticleSummary} from '@/lib/api-contract';
import {siteUrl} from '@/lib/metadata';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife('hours');
  const [{courses}, guides] = await Promise.all([getCatalog(), apiGetAll<HelpArticleSummary>('/help/articles').catch(() => [])]);
  const paths = ['/learn', ...learningTopics.map(topic => learningPath(topic.slug)), '/', '/courses', '/about', '/business', '/teach', '/contact', '/contact/form', '/guides', '/faq', '/verify', '/status', '/brand', '/terms', '/privacy', '/data-protection', ...guides.map(g => `/guides/${g.id}`), ...courses.map(c => `/courses/${c.id}`)];
  return [...new Set(paths)].map(path => ({url: new URL(path, siteUrl).href}));
}
