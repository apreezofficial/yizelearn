'use client';

import {GoBack, GoOut, GoRight} from '@/components/Glyph';
import Link from 'next/link';
import { useApi, usePagedApi } from '@/lib/use-api';
import type { CourseCard as ApiCourseCard } from '@/lib/api-contract';
import { toCourse } from '@/lib/catalog-mapper';
import { CourseCard } from './CourseCard';
import ws from './Workspace.module.css';

type PublicInstructor = {
  id: string;
  fullName: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  website: string | null;
  links: { label: string; url: string }[];
  stats: {
    coursesCount: number;
    learnersCount: number;
    ratingAvg: number | null;
    ratingCount: number;
    reviewCount: number;
  };
};

const safeExternal = (url: string | null | undefined) =>
  url && /^https?:\/\//i.test(url) ? url : null;

export function PublicInstructorPage({ id }: { id: string }) {
  const profile = useApi<PublicInstructor>(
    `/instructors/${encodeURIComponent(id)}`,
    false,
  );
  const courses = usePagedApi<ApiCourseCard>(
    `/instructors/${encodeURIComponent(id)}/courses?limit=24`,
    false,
  );

  const initials = (profile.data?.fullName ?? '?')
    .split(/\s+/)
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <main style={{ flex: 1, maxWidth: 1120, width: '100%', margin: '0 auto', padding: '40px 24px 72px' }}>
        <div style={{ marginBottom: 20 }}>
          <Link className={ws.backBtn} href="/courses">
            <GoBack />Back to courses
          </Link>
        </div>

        {profile.loading && !profile.data ? (
          <p>Loading instructor profile…</p>
        ) : profile.error || !profile.data ? (
          <div className={ws.empty}>
            <strong>Instructor profile unavailable</strong>
            <p>{profile.error || 'We could not find this instructor profile.'}</p>
            <Link className={ws.btnLink} href="/courses">
              Browse all courses<GoRight />
            </Link>
          </div>
        ) : (
          <>
            <section
              style={{
                padding: 28,
                borderRadius: 20,
                border: '1px solid var(--sand-line)',
                background: 'var(--surface)',
                display: 'grid',
                gap: 20,
                marginBottom: 32,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
                {profile.data.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={profile.data.avatarUrl}
                    alt={profile.data.fullName}
                    style={{ width: 84, height: 84, borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    style={{
                      width: 84,
                      height: 84,
                      borderRadius: '50%',
                      background: '#1C1F33',
                      color: '#F0B74A',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 26,
                      fontWeight: 800,
                    }}
                  >
                    {initials}
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 220 }}>
                  <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--blue700)' }}>
                    Instructor
                  </p>
                  <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', lineHeight: 1.15 }}>
                    {profile.data.fullName}
                  </h1>
                  {profile.data.headline && (
                    <p style={{ margin: '6px 0 0', fontSize: 16, color: 'var(--muted)' }}>
                      {profile.data.headline}
                    </p>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                {[
                  ['Courses', String(profile.data.stats.coursesCount)],
                  ['Learners', profile.data.stats.learnersCount.toLocaleString()],
                  [
                    'Average rating',
                    profile.data.stats.ratingAvg != null
                      ? `${profile.data.stats.ratingAvg.toFixed(1)} (${profile.data.stats.ratingCount})`
                      : 'New',
                  ],
                  ['Reviews', profile.data.stats.reviewCount.toLocaleString()],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      border: '1px solid var(--sand-line)',
                      background: 'var(--cream)',
                    }}
                  >
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--muted)' }}>{label}</span>
                    <strong style={{ display: 'block', fontSize: 22, marginTop: 4 }}>{val}</strong>
                  </div>
                ))}
              </div>

              {profile.data.bio && (
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                  {profile.data.bio}
                </p>
              )}

              {(safeExternal(profile.data.website) || profile.data.links.length > 0) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {safeExternal(profile.data.website) && (
                    <a
                      className={ws.btnLink}
                      href={safeExternal(profile.data.website)!}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Website<GoOut />
                    </a>
                  )}
                  {profile.data.links.map(link => {
                    const href = safeExternal(link.url);
                    return href ? (
                      <a
                        key={link.url}
                        className={ws.btnLink}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {link.label}<GoOut />
                      </a>
                    ) : null;
                  })}
                </div>
              )}
            </section>

            <section>
              <h2 style={{ margin: '0 0 18px', fontSize: 22 }}>
                Courses by {profile.data.fullName}
              </h2>
              {courses.loading && !courses.items.length ? (
                <p>Loading courses…</p>
              ) : courses.items.length ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                    gap: 20,
                  }}
                >
                  {courses.items.map(c => (
                    <CourseCard key={c.id} course={toCourse(c)} />
                  ))}
                </div>
              ) : (
                <div className={ws.empty}>
                  <strong>No published courses yet</strong>
                  <p>Check back soon for courses from this instructor.</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>
  );
}
