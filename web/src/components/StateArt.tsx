import Image from 'next/image';
import type {ReactNode} from 'react';
import {scene, type Scene} from '@/lib/characters';
import s from './StateArt.module.css';

/**
 * A friendly message with an illustration, for empty lists, errors and "not found" screens.
 * Works in server and client components; the picture floats gently unless the visitor prefers reduced motion.
 */
export function StateArt({art = 'learner-python-class', title, children, actions, compact, role}: {
  art?: Scene;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
  role?: 'alert' | 'status';
}) {
  return <section className={`${s.box} ${compact ? s.compact : ''}`} role={role}>
    <div className={s.art} aria-hidden>
      <span className={`${s.blob} ${s.b1}`} /><span className={`${s.blob} ${s.b2}`} />
      <Image src={scene(art)} alt="" width={320} height={290} />
    </div>
    <div className={s.copy}>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {actions && <div className={s.actions}>{actions}</div>}
    </div>
  </section>;
}
