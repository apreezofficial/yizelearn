// View models for server-supplied course details. No generated curriculum or reviews.
export type Lecture = {id: string; title: string; minutes: number; type?: string; preview?: boolean; locked?: boolean};
export type Module = {title: string; lectures: Lecture[]};
export type DetailReview = {id: string; rating: number; comment: string | null; author: string; date: string};
export type Detail = {unavailable?: string[]; sub: string; learn: string[]; modules: Module[]; needs: string[]; about: string[]; bio: string; instructorAvatar?: string | null; language?: string; hasCertificate?: boolean; publishedAt?: string | null; reviews?: {avg: number | null; count: number; items: DetailReview[]}};
export const totalLectures = (d: Detail) => d.modules.reduce((n, m) => n + m.lectures.length, 0);
export const totalMinutes = (d: Detail) => d.modules.reduce((n, m) => n + m.lectures.reduce((a, l) => a + l.minutes, 0), 0);
