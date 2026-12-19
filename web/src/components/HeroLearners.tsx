'use client';

import {useEffect, useRef, useState} from 'react';
import s from './HeroLearners.module.css';

// Three different portraits, picked by hand so no two faces ever match.
const FACES = ['avatar-1', 'avatar-4', 'avatar-6'];
const DURATION = 1800;

/** Counts from 0 to `to` once it scrolls into view. Reduced-motion visitors get the final number straight away. */
function useCountUp(to: number) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setValue(to); return; }
    let frame = 0;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - start) / DURATION, 1);
        setValue(Math.round(to * (1 - Math.pow(1 - t, 4))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, {threshold: 0.4});
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, [to]);
  return {ref, value};
}

/**
 * Three small faces and a live "learning" counter under the hero text.
 * `count` is the real number of learners; without one only the faces and the word show, so we never print a made-up figure.
 */
export function HeroLearners({count}: {count?: number}) {
  const hasCount = typeof count === 'number' && count > 0;
  const {ref, value} = useCountUp(hasCount ? count : 0);
  return <div className={s.wrap}>
    <div className={s.faces} aria-hidden>
      {FACES.map((face, i) => <span key={face + i} className={s.face} style={{'--i': i} as React.CSSProperties}>
        <img src={`/characters/${face}.webp`} alt="" width={44} height={44} />
      </span>)}
    </div>
    <p className={s.text}>
      <span className={s.dot} aria-hidden />
      {hasCount && <b ref={ref} aria-label={`${count!.toLocaleString('en')} learners`}>{value.toLocaleString('en')}</b>}
      <span>{hasCount ? 'learning' : 'Learners are learning now'}</span>
    </p>
  </div>;
}
