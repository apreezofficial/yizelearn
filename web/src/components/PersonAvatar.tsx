'use client';

import {useState} from 'react';
import {avatarFor} from '@/lib/characters';

/**
 * A round picture of a person. Uses their own photo when they have one (and it loads); otherwise one of our illustrated
 * faces, chosen from their name so it never changes. Pass `size` for a fixed size, or leave it out and size it with CSS.
 */
export function PersonAvatar({name, src, size, className}: {name: string; src?: string | null; size?: number; className?: string}) {
  const [broken, setBroken] = useState(false);
  const photo = src && !broken ? src : null;
  const url = photo ?? avatarFor(name);
  return <span
    className={className}
    aria-hidden
    style={{display: 'inline-block', flex: 'none', overflow: 'hidden', borderRadius: '50%', background: '#DBE8FA', ...(size ? {width: size, height: size} : {})}}>
    {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the API's own storage; illustrations are small static files */}
    <img src={url} alt="" width={size ?? 96} height={size ?? 96} loading="lazy" onError={() => setBroken(true)} style={{display: 'block', width: '100%', height: '100%', objectFit: 'cover'}} />
  </span>;
}
