import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const snapshots = JSON.parse(
  await readFile(new URL('src/lib/og-snapshots.json', root), 'utf8'),
);
const pages = JSON.parse(
  await readFile(new URL('src/lib/page-info.json', root), 'utf8'),
);
const base = process.env.METADATA_TEST_URL || 'http://localhost:3003';
const origin = 'https://yizelearn.com';
const attribute = (tag, name) =>
  tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]?.replaceAll('&amp;', '&');
const errors = [],
  titles = new Set(),
  descriptions = new Set(),
  imageUrls = new Set();
const privatePage = path =>
  /^\/(dashboard|instructor|admin|manager|lessons)(\/|$)/.test(path) ||
  [
    '/login',
    '/signup',
    '/checkout',
    '/auth/callback',
    '/certificates/preview',
  ].includes(path) ||
  path.startsWith('/verify/');
const sampleId = '11111111-1111-4111-8111-111111111111';
const paths = [
  ...Object.keys(pages).map(p => p.replace('[id]', sampleId)),
  '/verify/CERT-0000000001',
];
async function check(path) {
  try {
    const res = await fetch(new URL(path, base), {
      headers: { 'User-Agent': 'Twitterbot/1.0' },
    });
    assert.equal(res.status, 200, `${path} HTTP response`);
    const html = await res.text();
    const tags = [...html.matchAll(/<meta\s[^>]*>/g)].map(m => m[0]);
    const value = name =>
      attribute(
        tags.find(
          t =>
            attribute(t, 'property') === name || attribute(t, 'name') === name,
        ) ?? '',
        'content',
      );
    for (const key of [
      'description',
      'og:title',
      'og:description',
      'og:url',
      'og:image',
      'og:image:width',
      'og:image:height',
      'og:image:alt',
      'twitter:title',
      'twitter:description',
      'twitter:image',
    ])
      assert(value(key), `${path} missing ${key}`);
    assert.equal(value('twitter:card'), 'summary_large_image', path);
    assert.equal(value('og:image:width'), '1200', path);
    assert.equal(value('og:image:height'), '630', path);
    assert.equal(
      new URL(value('og:url')).href,
      new URL(origin + path).href,
      `${path} OG URL`,
    );
    assert.equal(value('google-site-verification'), 'rZ8kn-cU8OiNG5_NVnxjCfj-v9o-UZqEcqaV39YpGzc', `${path} Google verification tag`);
    const image = new URL(value('og:image'));
    assert.equal(image.origin, origin, `${path} OG domain`);
    assert.equal(value('twitter:image'), image.href, `${path} Twitter image`);
    if (snapshots[path])
      assert.equal(image.pathname, snapshots[path], `${path} snapshot`);
    assert(!imageUrls.has(image.href), `${path} repeats an OG image`);
    imageUrls.add(image.href);
    const imageRes = await fetch(new URL(image.pathname + image.search, base));
    assert.equal(imageRes.status, 200, `${path} image HTTP response`);
    assert.match(
      imageRes.headers.get('content-type') ?? '',
      /^image\/(png|jpeg)/,
      `${path} image type`,
    );
    const bytes = Buffer.from(await imageRes.arrayBuffer());
    assert(bytes.length > 1000, `${path} empty image`);
    if (image.pathname === '/og/image') {
      assert.equal(bytes.readUInt32BE(16), 1200);
      assert.equal(bytes.readUInt32BE(20), 630);
    }
    const links = [...html.matchAll(/<link\s[^>]*>/g)].map(m => m[0]);
    assert.equal(
      new URL(
        attribute(
          links.find(t => attribute(t, 'rel') === 'canonical') ?? '',
          'href',
        ),
      ).href,
      new URL(origin + path).href,
      `${path} canonical`,
    );
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert(title, `${path} title`);
    assert(!titles.has(title), `${path} repeats a title`);
    titles.add(title);
    assert(
      !descriptions.has(value('description')),
      `${path} repeats a description`,
    );
    descriptions.add(value('description'));
    if (privatePage(path))
      assert(
        value('robots')?.includes('noindex'),
        `${path} must not be indexed`,
      );
    else
      assert(
        !value('robots')?.includes('noindex'),
        `${path} must be indexable`,
      );
    const jsonld = [
      ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
      ),
    ].map(m => JSON.parse(m[1]));
    assert(
      jsonld.some(d =>
        d['@graph']?.some(
          n => n['@type'] === 'WebSite' && n.url === origin + '/',
        ),
      ),
      `${path} website schema`,
    );
    if (!privatePage(path))
      assert(
        jsonld.some(d => d['@graph']?.some(n => n.url === origin + path)),
        `${path} page schema`,
      );
  } catch (error) {
    errors.push(error.message);
  }
}
for (let i = 0; i < paths.length; i += 3)
  await Promise.all(paths.slice(i, i + 3).map(check));
try {
  const robots = await fetch(new URL('/robots.txt', base)).then(r => r.text());
  assert(
    robots.includes(`Sitemap: ${origin}/sitemap.xml`),
    'robots sitemap domain',
  );
  assert(
    robots.includes('Disallow: /api/') && robots.includes('Disallow: /yz/'),
    'robots API exclusions',
  );
  const sitemap = await fetch(new URL('/sitemap.xml', base)).then(r =>
    r.text(),
  );
  assert(sitemap.includes('<urlset'), 'sitemap XML');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert(urls.length >= 14, 'sitemap public pages');
  assert.equal(new Set(urls).size, urls.length, 'duplicate sitemap URLs');
  for (const url of urls) {
    assert.equal(new URL(url).origin, origin);
    assert(!privatePage(new URL(url).pathname), 'private URL in sitemap');
  }
  assert(!urls.includes(origin + '/guide'), 'alias in sitemap');
  const alias = await fetch(new URL('/guide', base), { redirect: 'manual' });
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('location'), '/guides');
  const missing = await fetch(new URL('/guides/not-a-real-guide', base), {
    headers: { 'User-Agent': 'Twitterbot/1.0' },
  });
  assert.equal(missing.status, 404, 'missing guide must be 404');
  assert(
    (await missing.text()).includes('noindex'),
    'missing guide must not be indexed',
  );
} catch (error) {
  errors.push(error.message);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else
  console.log(
    `Verified ${paths.length} pages: unique titles, descriptions and OG images; canonical yizelearn.com URLs; image responses; indexing rules; JSON-LD; robots.txt; sitemap.xml; redirects and missing-guide status.`,
  );
