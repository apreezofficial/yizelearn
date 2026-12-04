# Social previews and SEO

The canonical public origin is always `https://yizelearn.com`, including metadata rendered in local and Vercel preview environments. Deployment hostnames and `SITE_URL` cannot replace it.

- `public/og/home.png` is distinct custom homepage artwork; editable source: `scripts/og/home.svg`.
- Public marketing and service pages have separate 1200 × 630 snapshots in `src/lib/og-snapshots.json`.
- Other pages use `/og/image?path=...`: solid brand artwork using that page's public title and description. Real course and guide titles come from the API. Private workspace previews use only generic route descriptions, never account data or tokens.
- Recapture a snapshot after a public page's layout changes. Use a signed-out browser, dismiss consent, wait for visible content and capture the page. Never publish screenshots containing authenticated personal data.
- Re-render the homepage image from `web/` with `node -e "require('sharp')('scripts/og/home.svg').png().toFile('public/og/home.png')"`.
- `/sitemap.xml` includes public canonical routes and actual published course/guide records. It excludes authentication, checkout, private workspaces and personal certificate links. `/guide` redirects to `/guides`.
- Private pages carry `noindex, nofollow`. They remain crawlable so crawlers can read noindex; API and proxy routes are disallowed in `/robots.txt`. Robots directives are not authorization.
- Schema.org data is embedded as JSON-LD, not a separate schema.xml: Organization, WebSite, public WebPage/BreadcrumbList, Course and guide Article. Values come from visible content and API records, with safe script serialization. No invented ratings, policies or achievements.
- Run `npm run build`, serve the result, then `METADATA_TEST_URL=http://localhost:3003 npm run check:metadata` for canonical, indexing, structured data and social-image checks.
