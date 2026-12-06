import { absoluteUrl, pageInfo } from '@/lib/metadata';

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // API-authored names/descriptions must never be able to close a script element.
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}

export function SiteSchema() {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': absoluteUrl('/#organization'),
            name: 'yizelearn',
            url: absoluteUrl('/'),
            logo: absoluteUrl('/logo.png'),
          },
          {
            '@type': 'WebSite',
            '@id': absoluteUrl('/#website'),
            name: 'yizelearn',
            url: absoluteUrl('/'),
            inLanguage: 'en',
            publisher: { '@id': absoluteUrl('/#organization') },
          },
        ],
      }}
    />
  );
}

export function PageSchema({
  path,
  title,
  description,
}: {
  path: string;
  title?: string;
  description?: string;
}) {
  const entry = pageInfo[path];
  const name = title ?? entry?.title;
  if (!name) return null;
  const url = absoluteUrl(path);
  const type =
    path === '/contact'
      ? 'ContactPage'
      : path === '/about'
      ? 'AboutPage'
      : ['/courses', '/guides', '/learn'].includes(path)
      ? 'CollectionPage'
      : 'WebPage';
  const crumbs = [{ name: 'Home', item: absoluteUrl('/') }];
  if (path.startsWith('/courses/'))
    crumbs.push({ name: 'Courses', item: absoluteUrl('/courses') });
  if (path.startsWith('/learn/'))
    crumbs.push({ name: 'Learn', item: absoluteUrl('/learn') });
  if (path.startsWith('/guides/'))
    crumbs.push({ name: 'Guides', item: absoluteUrl('/guides') });
  if (path !== '/') crumbs.push({ name, item: url });
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': type,
            '@id': `${url}#webpage`,
            url,
            name,
            description: description ?? entry?.description,
            inLanguage: 'en',
            isPartOf: { '@id': absoluteUrl('/#website') },
            publisher: { '@id': absoluteUrl('/#organization') },
            breadcrumb: { '@id': `${url}#breadcrumbs` },
          },
          {
            '@type': 'BreadcrumbList',
            '@id': `${url}#breadcrumbs`,
            itemListElement: crumbs.map((crumb, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              ...crumb,
            })),
          },
        ],
      }}
    />
  );
}
