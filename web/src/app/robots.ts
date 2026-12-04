import type {MetadataRoute} from 'next';
import {absoluteUrl} from '@/lib/metadata';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {userAgent: '*', allow: '/', disallow: ['/api/', '/yz/', '/join/']},
    // Private pages are crawlable so robots can see their noindex directive.
    // Authentication and API authorization protect their data, not robots.txt.
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
