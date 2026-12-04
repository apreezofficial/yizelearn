import { ImageResponse } from 'next/og';
import { pageInfo } from '@/lib/metadata';
import { getCourseView } from '@/lib/catalog';
import { getGuide } from '@/lib/seo-content';
import { isUuid } from '@/lib/api';

/** Public social artwork only: never reads a session or exposes private account data. */
export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get('path') ?? '/';
  if (path.length > 250 || !path.startsWith('/') || path.startsWith('//'))
    return new Response('Invalid page', { status: 400 });
  let entry = pageInfo[path];
  const parts = path.split('/');
  if (parts.length === 3 && parts[1] === 'courses' && isUuid(parts[2])) {
    const view = await getCourseView(parts[2]).catch(() => null);
    if (view)
      entry = {
        title: view.course.title,
        description:
          view.detail.sub || `Explore ${view.course.topic} with yizelearn.`,
      };
  }
  if (parts.length === 3 && parts[1] === 'guides' && isUuid(parts[2])) {
    const guide = await getGuide(parts[2]).catch(() => null);
    if (guide)
      entry = {
        title: guide.title,
        description:
          guide.lead ?? `Read ${guide.title} in the yizelearn help centre.`,
      };
  }
  if (parts.length === 3 && parts[1] === 'verify')
    entry = {
      title: 'Verify a shared certificate',
      description:
        'Check a certificate number against the yizelearn issuance records.',
    };
  if (!entry) {
    const pattern = Object.keys(pageInfo).find(
      key => key.includes('[id]') && path.startsWith(key.split('[id]')[0]),
    );
    const parent = Object.keys(pageInfo)
      .filter(key => key !== '/' && path.startsWith(key + '/'))
      .sort((a, b) => b.length - a.length)[0];
    entry = pageInfo[pattern ?? parent ?? '/'];
  }
  const section = parts[1] || 'learn';
  const dark = ['admin', 'instructor', 'verify'].includes(section);
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: dark ? '#10233E' : '#F8F6EF',
          color: dark ? '#F8F6EF' : '#10233E',
          padding: '58px 68px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -95,
            top: -140,
            width: 520,
            height: 520,
            borderRadius: 260,
            background: dark ? '#244974' : '#DCE9F8',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 20,
            bottom: -175,
            width: 420,
            height: 420,
            borderRadius: 210,
            border: '65px solid #EAB65B',
            display: 'flex',
          }}
        />
        <div
          style={{
            display: 'flex',
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: -1,
          }}
        >
          yizelearn<span style={{ color: '#C99535' }}>.</span>
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 57,
            fontSize: 17,
            letterSpacing: 4,
            textTransform: 'uppercase',
            color: dark ? '#B6CFEF' : '#446C9F',
          }}
        >
          {section.replaceAll('-', ' ')}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: entry.title.length > 65 ? 49 : 58,
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: -2,
            maxWidth: 880,
            marginTop: 20,
          }}
        >
          {entry.title.slice(0, 150)}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 23,
            lineHeight: 1.45,
            marginTop: 23,
            maxWidth: 790,
            color: dark ? '#C9D8E9' : '#52637A',
          }}
        >
          {entry.description.slice(0, 180)}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 'auto',
            fontSize: 18,
            letterSpacing: 1,
          }}
        >
          yizelearn.com
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'X-Robots-Tag': 'noindex',
      },
    },
  );
}
