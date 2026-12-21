'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import s from './Logo.module.css';

function isChristmasCapSeason(d = new Date()) {
  return d.getMonth() === 11 && d.getDate() <= 26;
}

/** The logo without its dark pill in light mode (letters recoloured to stay readable), the original in dark mode. */
export function Logo({width, height, alt, priority}: {width: number; height: number; alt: string; priority?: boolean}) {
  const [festive, setFestive] = useState(false);
  useEffect(() => {
    setFestive(isChristmasCapSeason());
  }, []);

  const capSize = Math.max(20, Math.round(height * 0.72));
  return <span className={s.logo}>
    <Image className={s.light} src="/logo-light.png" alt={alt} width={width} height={height} priority={priority} />
    <Image className={s.dark} src="/logo.png" alt="" aria-hidden width={width} height={height} priority={priority} />
    {festive && (
      <svg
        className={s.cap}
        width={capSize}
        height={capSize}
        viewBox="0 0 64 64"
        aria-hidden="true"
        style={{
          top: -Math.round(capSize * 0.34),
          left: -Math.round(capSize * 0.16),
        }}>
        <path
          d="M14 40 C16 18, 32 8, 52 16 C44 18, 40 24, 42 40 Z"
          fill="#D92D20"
          stroke="#B42318"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M36 13 C44 13, 50 15, 53 20"
          fill="none"
          stroke="#B42318"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect x="9" y="36" width="38" height="11" rx="5.5" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.6" />
        <circle cx="53" cy="21" r="6" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.6" />
      </svg>
    )}
  </span>;
}
