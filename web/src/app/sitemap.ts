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
  const paths = ['/', '/courses', '/about', '/business', '/teach', '/contact', '/guides', '/faq', '/verify', '/status', '/brand', '/terms', '/privacy', ...guides.map(g => `/guides/${g.id}`), ...courses.map(c => `/courses/${c.id}`)];
  return paths.map(path => ({url: new URL(path, siteUrl).href}));
}
