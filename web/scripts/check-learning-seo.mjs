import assert from 'node:assert/strict';
const base = process.env.METADATA_TEST_URL || 'http://localhost:3015';
const origin = 'https://yizelearn.com';
const sitemapResponse = await fetch(`${base}/sitemap.xml`);
assert.equal(sitemapResponse.status, 200);
const sitemap = await sitemapResponse.text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname).filter(path => path === '/learn' || path.startsWith('/learn/'));
assert.equal(paths.length, 11, 'all published learning routes must appear in sitemap');
const titles = new Set(), descriptions = new Set(), images = new Set();
for (const path of paths) {
  const response = await fetch(new URL(path, base), {headers: {'User-Agent': 'Twitterbot/1.0'}});
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const tags = [...html.matchAll(/<meta\s[^>]*>/g)].map(match => match[0]);
  const attribute = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]?.replaceAll('&amp;', '&');
  const meta = name => attribute(tags.find(tag => attribute(tag, 'name') === name || attribute(tag, 'property') === name) || '', 'content');
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert(title && !titles.has(title), `${path} needs a unique title`);
  titles.add(title);
  const description = meta('description');
  assert(description && !descriptions.has(description), `${path} needs a unique description`);
  descriptions.add(description);
  assert.equal(meta('og:url'), `${origin}${path}`, `${path} canonical social URL`);
  const canonical = [...html.matchAll(/<link\s[^>]*>/g)].map(match => match[0]).find(tag => attribute(tag, 'rel') === 'canonical');
  assert.equal(attribute(canonical || '', 'href'), `${origin}${path}`);
  assert(!meta('robots')?.includes('noindex'), `${path} should be indexable`);
  const image = meta('og:image');
  assert(image && !images.has(image), `${path} needs distinct social artwork`);
  images.add(image);
  const artwork = await fetch(new URL(new URL(image).pathname + new URL(image).search, base));
  assert.equal(artwork.status, 200, `${path} social image must load`);
  assert(artwork.headers.get('content-type')?.startsWith('image/'), `${path} social image MIME type`);
  const graphs = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(match => JSON.parse(match[1]));
  const nodes = graphs.flatMap(graph => graph['@graph'] || [graph]);
  assert(nodes.some(node => node['@type'] === 'BreadcrumbList'), `${path} breadcrumb schema`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${path} single main heading`);
  if (path !== '/learn') {
    assert(html.includes('Put it into practice'), `${path} practice project missing`);
    assert(html.includes('Available '), `${path} live course availability missing`);
    assert(html.includes('href="/learn"'), `${path} missing hub link`);
  } else {
    for (const detail of paths.filter(item => item !== '/learn')) assert(html.includes(`href="${detail}"`), `hub does not link to ${detail}`);
  }
}
const invalid = await fetch(`${base}/learn/this-skill-does-not-exist`);
assert.equal(invalid.status, 404, 'unknown skills must return 404');
const imageResponse = await fetch(`${base}/og/image?path=${encodeURIComponent('/learn/python')}`);
assert.equal(imageResponse.status, 200);
assert(imageResponse.headers.get('content-type')?.startsWith('image/'));
console.log(`Verified ${paths.length} SEO learning routes: sitemap, unique metadata, canonicals, social artwork, headings, schema, internal links and unknown-route 404.`);
