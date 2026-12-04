'use client';

import Link from 'next/link';
import {HugeiconsIcon} from '@hugeicons/react';
import {AiBrain01Icon, BookOpen01Icon, ComputerSettingsIcon, DatabaseIcon, FavouriteIcon, Megaphone01Icon, SourceCodeIcon, StarIcon} from '@hugeicons/core-free-icons';
import {formatMoney, type Course} from '@/lib/courses';
import s from './CourseCard.module.css';

/** An icon for any category name, including ones the API defines. */
export function iconFor(category: string) {
  const n = category.toLowerCase();
  if (/\b(ai|ml|machine|robot)/.test(n)) return AiBrain01Icon;
  if (/market|social|seo|brand/.test(n)) return Megaphone01Icon;
  if (/data|sql/.test(n)) return DatabaseIcon;
  if (/program|code|develop|software|web/.test(n)) return SourceCodeIcon;
  if (/\bit\b|tech|network|hardware|support/.test(n)) return ComputerSettingsIcon;
  return BookOpen01Icon;
}

export {useWish} from '@/lib/wishlist';
import {useWish} from '@/lib/wishlist';

export function Heart({id, className}: {id: string; className?: string}) {
  const [on, toggle, status] = useWish(id);
  return <button className={`${s.heart} ${on ? s.hearted : ''} ${className ?? ''}`} aria-label={on ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={on} disabled={status.busy} title={status.error || undefined}
    onClick={e => { e.preventDefault(); e.stopPropagation(); toggle(); }}>
    <HugeiconsIcon icon={FavouriteIcon} size={22} strokeWidth={2} />{status.error && <span role="alert">{status.error}</span>}
  </button>;
}

/** Udemy home-page card: bordered box, inset picture, bold title, instructor, badge and rating pills, price and a button. */
export function CourseCard({course: c, wide, href = `/courses/${c.id}`}: {course: Course; wide?: boolean; href?: string}) {
  return <Link href={href} className={`${s.card} ${wide ? s.wide : ''}`}>
    <div className={s.art} data-tone={c.tone}>
      {c.thumbnailUrl
        // eslint-disable-next-line @next/next/no-img-element -- thumbnails come from the API's own storage, not a fixed host
        ? <img src={c.thumbnailUrl} alt="" className={s.photo} loading="lazy" />
        : <><HugeiconsIcon icon={iconFor(c.category)} size={56} strokeWidth={1.4} className={s.glyph} /><span className={s.topic}>{c.topic}</span></>}
      <Heart id={c.id} />
    </div>
    <div className={s.body}>
      <h3>{c.title}</h3>
      <p className={s.by}>{c.instructor}</p>
      <div className={s.pills}>
        {c.tag && <span className={s.chip}>{c.tag === 'New' ? 'New' : 'Bestseller'}</span>}
        {c.reviews > 0
          ? <><span className={s.pill}><HugeiconsIcon icon={StarIcon} size={11} className={s.starOn} /><b>{c.rating.toFixed(1)}</b></span><span className={s.pill}>{c.reviews.toLocaleString()} ratings</span></>
          : <span className={s.pill}>New course</span>}
      </div>
      <div className={s.foot}>
        <p className={s.meta}><b>{c.price === 0 ? 'Free' : formatMoney(c.priceMoney)}</b>{c.was && <s>{formatMoney(c.listPriceMoney!)}</s>}</p>
        <span className={s.btn}>View course</span>
      </div>
    </div>
  </Link>;
}

/** Placeholder with the same shape as a card, shimmering while the list "loads". */
export function CardSkeleton({wide}: {wide?: boolean}) {
  return <div className={`${s.card} ${wide ? s.wide : ''}`} aria-hidden>
    <div className={`${s.art} ${s.shimmer}`} />
    <div className={s.body}>
      <div className={`${s.line} ${s.shimmer}`} style={{width: '90%'}} />
      <div className={`${s.line} ${s.shimmer}`} style={{width: '60%'}} />
      <div className={`${s.line} ${s.shimmer}`} style={{width: '70%', marginTop: 18}} />
      <div className={`${s.line} ${s.shimmer}`} style={{width: '40%'}} />
    </div>
  </div>;
}
