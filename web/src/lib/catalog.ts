import {cacheLife} from 'next/cache';
import {ApiError, apiGet, apiGetAll, isUuid, type ApiCategory, type ApiCourseCard, type ApiCourseDetail, type ApiCurriculum, type ApiReviews} from './api';
import {type Course} from './courses';
import {type Detail} from './courseDetail';

// Production catalogue: API data only. Empty and unavailable are distinct states.
export type CatalogCategory = {name: string; slug: string; topics: string[]; count: number};
export type CatalogData = {source: 'api'; courses: Course[]; categories: CatalogCategory[]; error?: string};
export type CourseView = {source: 'api'; course: Course; detail: Detail; more: Course[]};

export {toCourse} from './catalog-mapper';
import {toCourse} from './catalog-mapper';

/** Read every published course using the documented cursor pagination. Empty and unavailable are distinct states. */
export async function getCatalog(): Promise<CatalogData> {
  'use cache';
  cacheLife({stale: 30, revalidate: 15, expire: 300});
  try {
    const [cats, list] = await Promise.all([
      apiGetAll<ApiCategory>('/categories'), apiGetAll<ApiCourseCard>('/courses', {sort: 'popular'}),
    ]);
    const courses = list.map(toCourse);
    return {source: 'api', courses, categories: cats.map(c => ({name: c.name, slug: c.slug, topics: [], count: c.courseCount}))};
  } catch (error) {
    return {source: 'api', courses: [], categories: [], error: error instanceof Error ? error.message : 'The catalogue is unavailable.'};
  }
}

const paragraphs = (s: string | null) => (s ?? '').split(/\n{2,}/).map(x => x.trim()).filter(Boolean);

/** One course page from the API, including curriculum, reviews and similar courses. */
export async function getCourseView(id: string): Promise<CourseView | null> {
  'use cache';
  cacheLife({stale: 30, revalidate: 15, expire: 300});
  if (!isUuid(id)) return null;
  try {
    const [d, cur, rev, sim] = await Promise.all([
      apiGet<ApiCourseDetail>(`/courses/${id}`),
      apiGet<ApiCurriculum>(`/courses/${id}/curriculum`).catch(() => null),
      apiGet<ApiReviews>(`/courses/${id}/reviews`, {limit: 6}).catch(() => null),
      apiGet<{data: ApiCourseCard[]}>(`/courses/${id}/similar`, {limit: 4}).catch(() => null),
    ]);
    const course = {...toCourse(d), hours: Math.round((cur?.durationMin ?? d.durationMin ?? 0) / 60 * 10) / 10};
    const detail: Detail = {
      unavailable: [!cur ? 'Course curriculum' : '', !rev ? 'Reviews' : '', !sim ? 'Related courses' : ''].filter(Boolean),
      language: d.language, hasCertificate: d.hasCertificate, publishedAt: d.publishedAt, sub: d.subtitle ?? '', learn: d.learnPoints, needs: [], about: paragraphs(d.about), bio: d.instructor.headline ?? '', instructorAvatar: d.instructor.avatarUrl,
      modules: (cur?.modules ?? []).map(m => ({title: m.title, lectures: m.lessons.map(l => ({id: l.id, type: l.type, locked: l.locked, title: l.title, minutes: l.durationMin ?? 0, preview: l.isPreview}))})),
      reviews: rev ? {avg: rev.summary.ratingAvg, count: rev.summary.ratingCount, items: rev.data.map(r => ({id: r.id, rating: r.rating, comment: r.comment, author: r.author.fullName, date: r.createdAt}))} : undefined,
    };
    return {source: 'api', course, detail, more: (sim?.data ?? []).map(toCourse)};
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
