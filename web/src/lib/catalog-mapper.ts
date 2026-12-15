import type {ApiCourseCard} from './api';
import type {Course} from './courses';

const level = (l: string) => l.charAt(0).toUpperCase() + l.slice(1);
const toneOf = (id: string): Course['tone'] => (([...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 5) as Course['tone']);

export function toCourse(c: ApiCourseCard): Course {
  return {
    id: c.id, title: c.title, subtitle: c.subtitle, instructor: c.instructor.fullName, instructorId: c.instructor.id,
    rating: c.ratingAvg ?? 0, reviews: c.ratingCount, price: c.price.amountMinor / 100, was: c.listPrice && c.listPrice.amountMinor > c.price.amountMinor ? c.listPrice.amountMinor / 100 : undefined, priceMoney: c.price, listPriceMoney: c.listPrice ?? undefined,
    hours: Math.round((c.durationMin ?? 0) / 60 * 10) / 10, level: level(c.level), category: c.category.name, topic: c.category.name,
    tone: toneOf(c.id), thumbnailUrl: c.thumbnailUrl ?? undefined,
  };
}

