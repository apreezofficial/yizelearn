/** The illustrated characters (public/characters). Portraits stand in for people without a photo; scenes decorate pages. */
export const AVATARS = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5', 'avatar-6', 'avatar-7', 'avatar-8'] as const;

/** The same name always gives the same face, on every page and every visit. */
export function avatarFor(seed: string): string {
  // FNV-1a, then a final mix, so similar names still get different faces.
  let h = 2166136261;
  for (const ch of seed.trim().toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return `/characters/${AVATARS[(h >>> 0) % AVATARS.length]}.webp`;
}

export type Scene = 'teacher-board' | 'teacher-python' | 'learner-live-class' | 'learner-python-class';
export const scene = (name: Scene) => `/characters/${name}.webp`;
