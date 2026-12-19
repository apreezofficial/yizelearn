'use client';

import {GoRight} from '@/components/Glyph';
import {formatDate, languageName} from '@/lib/format';
import Link from 'next/link';
import Image from 'next/image';
import {useEffect, useRef, useState} from 'react';
import {SolidIcon} from '@/components/SolidIcon';
import {Award01Icon, ArrowDown01Icon, Calendar03Icon, CheckmarkCircle02Icon, Clock01Icon, FavouriteIcon, Globe02Icon, InfinityIcon, PlayIcon, SmartPhone01Icon, StarIcon, Tick02Icon, VideoReplayIcon, QuestionMarkCircleIcon, PencilSquareIcon, DocumentTextIcon} from '@/components/SolidIcon';

const LESSON_ICONS: Record<string, typeof VideoReplayIcon> = {video: VideoReplayIcon, quiz: QuestionMarkCircleIcon, assignment: PencilSquareIcon, document: DocumentTextIcon};
import {formatMoney, type Course} from '@/lib/courses';
import {totalLectures, totalMinutes, type Detail} from '@/lib/courseDetail';
import {CourseCard, Heart, iconFor, useWish} from './CourseCard';
import {EnrollButton} from './LiveCommerce';
import {CoursePreviewPlayer} from './CoursePreviewPlayer';
import {PersonAvatar} from './PersonAvatar';
import s from './CoursePage.module.css';

const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);

function Stars({v}: {v: number}) {
  return <span className={s.stars} aria-label={`${v} out of 5`}>{[1, 2, 3, 4, 5].map(i => <SolidIcon key={i} icon={StarIcon} size={14} className={i <= Math.round(v) ? s.starOn : s.starOff} />)}</span>;
}

/** Single course page after Udemy's: dark header, sticky purchase card, what you'll learn, content list, requirements, instructor. */
export function CoursePage({course: c, detail: d, more}: {course: Course; detail: Detail; more: Course[]}) {
  const [open, setOpen] = useState<number[]>([0]);
  const [bar, setBar] = useState(false);
  const [wished, toggleWish] = useWish(c.id);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const head = useRef<HTMLElement>(null);

  const previewLectures = d.modules.flatMap(m => m.lectures).filter(l => l.preview);
  const activePreview = previewId ? previewLectures.find(l => l.id === previewId) ?? previewLectures[0] ?? null : null;

  useEffect(() => {
    if (!previewId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [previewId]);


  // Slim bar with the title and price once the header has scrolled away; and a bottom bar on phones.
  useEffect(() => {
    const onScroll = () => setBar((head.current?.getBoundingClientRect().bottom ?? 1) < 80);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty('--teach-bar', '76px');
    return () => { document.documentElement.style.removeProperty('--teach-bar'); };
  }, []);

  const lectures = totalLectures(d);
  const hours = c.hours;
  const off = c.was ? Math.round((1 - c.price / c.was) * 100) : 0;
  const allOpen = open.length === d.modules.length;
  const toggle = (i: number) => setOpen(o => (o.includes(i) ? o.filter(x => x !== i) : [...o, i]));

  const card = <aside className={s.buy}>
    <div className={s.preview} data-tone={c.tone}>
      {c.thumbnailUrl && <Image className={s.coverImage} src={c.thumbnailUrl} alt="" fill unoptimized sizes="(max-width: 760px) 100vw, 340px"/>}
      {previewLectures[0] ? <button type="button" className={s.previewTrigger} onClick={() => setPreviewId(previewLectures[0].id)} aria-label="Preview this course"><SolidIcon icon={iconFor(c.category)} size={72} strokeWidth={1.3}/><span className={s.play}><SolidIcon icon={PlayIcon} size={26}/></span><em>Preview this course</em></button> : <div className={s.previewFallback}><span className={s.courseCategory}>{c.category}</span><strong>{c.title}</strong><span className={s.previewCaption}>Course overview · {c.level}</span></div>}
    </div>
    <div className={s.buyBody}>
      <p className={s.price}><b>{c.price === 0 ? 'Free' : formatMoney(c.priceMoney)}</b>{c.was && <><s>{formatMoney(c.listPriceMoney!)}</s><span>{off}% off</span></>}</p>
      <EnrollButton courseId={c.id} className={s.enroll}/>
      <button className={s.wish} onClick={toggleWish} aria-pressed={wished}><SolidIcon icon={wished ? Tick02Icon : FavouriteIcon} size={18} strokeWidth={2} />{wished ? 'Saved to wishlist' : 'Save to wishlist'}</button>
      <p className={s.fine}>One purchase. Keep learning at your own pace. <Link href="/terms">Refund policy</Link></p>
      <h4>This course includes</h4>
      <ul>
        <li><SolidIcon icon={VideoReplayIcon} size={17} />{hours > 0 ? `${hours} ${hours === 1 ? 'hour' : 'hours'} of learning content` : lectures > 0 ? `${lectures} ${lectures === 1 ? 'lesson' : 'lessons'} in this course` : 'Self-paced learning'}</li>
        <li><SolidIcon icon={SmartPhone01Icon} size={17} />Learn on iPhone and Android</li>
        <li><SolidIcon icon={InfinityIcon} size={17} />Keep access after you finish</li>
        {d.hasCertificate && <li><SolidIcon icon={Award01Icon} size={17} />Certificate of completion</li>}
      </ul>
    </div>
  </aside>;

  return <div className={s.page}>
    <div className={`${s.mini} ${bar ? s.miniOn : ''}`} aria-hidden={!bar}>
      <div className={s.miniIn}><div><b>{c.title}</b><span><SolidIcon icon={StarIcon} size={13} />{c.reviews > 0 ? `${c.rating.toFixed(1)} (${c.reviews.toLocaleString()} ratings)` : 'New course'}</span></div>
        <p>{c.price === 0 ? 'Free' : formatMoney(c.priceMoney)}</p><EnrollButton courseId={c.id} className={s.miniBtn}/></div>
    </div>

    <header ref={head} className={s.header}>
      <div className={s.headIn}>
        <div className={s.headText}>
          <nav className={s.crumbs} aria-label="Breadcrumb"><Link href="/courses">Courses</Link><i>›</i><Link href={`/courses?category=${encodeURIComponent(c.category)}`}>{c.category}</Link>{c.topic !== c.category && <><i>›</i><span>{c.topic}</span></>}</nav>
          <h1>{c.title}</h1>
          <p className={s.sub}>{d.sub}</p>
          <div className={s.badges}>{c.tag && <span className={s.badge}>{c.tag === 'New' ? 'New' : 'Bestseller'}</span>}
            {c.reviews > 0 ? <span className={s.rate}><b>{c.rating.toFixed(1)}</b><Stars v={c.rating} /><u>({c.reviews.toLocaleString()} ratings)</u></span> : <span>No ratings yet</span>}</div>
          <p className={s.by}>Created by {c.instructorId ? <Link href={`/instructors/${encodeURIComponent(c.instructorId)}`}>{c.instructor}</Link> : <a href="#instructor">{c.instructor}</a>}</p>
          <div className={s.meta}><span><SolidIcon icon={Calendar03Icon} size={15} />{d.publishedAt ? `Published ${formatDate(d.publishedAt)}` : 'Short lessons'}</span><span><SolidIcon icon={Globe02Icon} size={15} />{d.language ? languageName(d.language) : 'Language not specified'}</span><span><SolidIcon icon={Clock01Icon} size={15} />{c.level}</span></div>
        </div>
      </div>
    </header>

    <div className={s.layout}>
      <div className={s.main}>{!!d.unavailable?.length && <p role="alert">{d.unavailable.join(', ')} could not be loaded. Refresh the page to try again.</p>}
        <div className={s.mobileCard}>{card}</div>

        {d.learn.length > 0 && <section className={s.learn}>
          <h2>What you&apos;ll learn</h2>
          <ul>{d.learn.map(l => <li key={l}><SolidIcon icon={CheckmarkCircle02Icon} size={18} />{l}</li>)}</ul>
        </section>}

        <section className={s.topics}>
          <h2>Explore related topics</h2>
          <div>{[...new Set([c.topic, c.category, c.level])].map(t => <Link key={t} href={`/courses?q=${encodeURIComponent(t)}`}>{t}</Link>)}</div>
        </section>

        {d.modules.length > 0 && <section>
          <h2>Course content</h2>
          <div className={s.contentHead}>
            <span>{d.modules.length} {d.modules.length === 1 ? 'section' : 'sections'} · {lectures} {lectures === 1 ? 'lesson' : 'lessons'} · {totalMinutes(d) > 0 ? `${dur(totalMinutes(d))} total length` : 'Learn at your own pace'}</span>
            <button onClick={() => setOpen(allOpen ? [] : d.modules.map((_, i) => i))}>{allOpen ? 'Collapse all sections' : 'Expand all sections'}</button>
          </div>
          <div className={s.acc}>
            {d.modules.map((m, i) => <div key={m.title} className={s.mod}>
              <button aria-expanded={open.includes(i)} onClick={() => toggle(i)}>
                <SolidIcon icon={ArrowDown01Icon} size={18} strokeWidth={2.2} className={open.includes(i) ? s.flip : ''} />
                <b>{m.title}</b><span>{m.lectures.length} {m.lectures.length === 1 ? 'lesson' : 'lessons'}{m.lectures.some(l => l.minutes > 0) ? ` · ${dur(m.lectures.reduce((a, l) => a + l.minutes, 0))}` : ''}</span>
              </button>
              <div className={`${s.panel} ${open.includes(i) ? s.panelOpen : ''}`}><div><ul>
                {m.lectures.map(l => <li key={l.id}><SolidIcon icon={LESSON_ICONS[l.type ?? 'video'] ?? VideoReplayIcon} size={16} /><span>{l.title}</span>{l.preview && <button type="button" onClick={() => setPreviewId(l.id)} className={s.prev}>Preview</button>}{l.minutes > 0 && <em>{dur(l.minutes)}</em>}</li>)}
              </ul></div></div>
            </div>)}
          </div>
        </section>}

        {d.needs.length > 0 && <section><h2>Requirements</h2><ul className={s.dots}>{d.needs.map(n => <li key={n}>{n}</li>)}</ul></section>}
        {d.about.length > 0 && <section><h2>Description</h2>{d.about.map(p => <p key={p} className={s.p}>{p}</p>)}</section>}

        {d.reviews && d.reviews.count > 0 && <section id="reviews">
          <h2>Learner reviews</h2>
          <p className={s.reviewSum}><SolidIcon icon={StarIcon} size={20} />{(d.reviews.avg ?? 0).toFixed(1)} course rating · {d.reviews.count.toLocaleString()} {d.reviews.count === 1 ? 'review' : 'reviews'}</p>
          <ul className={s.reviews}>{d.reviews.items.map(r => <li key={r.id}>
            <div><i>{r.author.split(' ').map(n => n[0]).join('').slice(0, 2)}</i><b>{r.author}</b><Stars v={r.rating} /><time>{formatDate(r.date)}</time></div>
            {r.comment && <p>{r.comment}</p>}
          </li>)}</ul>
        </section>}

        <section id="instructor">
          <h2>Instructor</h2>
          <div className={s.inst}>
            <PersonAvatar name={c.instructor} src={d.instructorAvatar} className={s.instAvatar} />
            <div><b>{c.instructorId ? <Link href={`/instructors/${encodeURIComponent(c.instructorId)}`}>{c.instructor}</Link> : c.instructor}</b><span>{c.category} instructor</span>
              <p className={s.p}>{d.bio}</p>
              {c.instructorId && <Link href={`/instructors/${encodeURIComponent(c.instructorId)}`} className={s.prev} style={{display: 'inline-flex', alignItems: 'center', marginTop: 6}}>View instructor profile<GoRight /></Link>}</div>
          </div>
        </section>
      </div>
      <div className={s.side}>{card}</div>
    </div>

    {more.length > 0 && <section className={s.more}>
      <h2>More in {c.category}</h2>
      <div className={s.moreGrid}>{more.map(m => <CourseCard key={m.id} course={m} />)}</div>
    </section>}

    <div className={s.phoneBar}>
      <div><b>{c.price === 0 ? 'Free' : formatMoney(c.priceMoney)}</b>{c.was && <s>{formatMoney(c.listPriceMoney!)}</s>}</div>
      <Heart id={c.id} className={s.phoneHeart} />
      <EnrollButton courseId={c.id} className={s.phoneBtn}/>
    </div>

    {activePreview && (
      <div
        className={s.modalBackdrop}
        role="dialog"
        aria-modal="true"
        aria-label={`Course preview: ${c.title}`}
        onClick={e => {
          if (e.target === e.currentTarget) setPreviewId(null);
        }}
      >
        <div className={s.modal}>
          <div className={s.modalHead}>
            <div>
              <span className={s.modalEyebrow}>Course preview</span>
              <h3>{c.title}</h3>
            </div>
            <button
              type="button"
              className={s.modalClose}
              onClick={() => setPreviewId(null)}
              aria-label="Close course preview"
            >
              ×
            </button>
          </div>
          <div className={s.modalBody}>
            <CoursePreviewPlayer
              key={activePreview.id}
              lessonId={activePreview.id}
              preview
              autoLoad
              autoPlay
              title={activePreview.title}
            />
            {previewLectures.length > 0 && (
              <div className={s.sampleList}>
                <p className={s.sampleTitle}>Free sample videos ({previewLectures.length})</p>
                <ul>
                  {previewLectures.map(item => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={item.id === activePreview.id ? s.sampleItemActive : s.sampleItem}
                        onClick={() => setPreviewId(item.id)}
                      >
                        <SolidIcon icon={PlayIcon} size={14} />
                        <span>{item.title}</span>
                        {item.minutes > 0 && <em>{dur(item.minutes)}</em>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    )}
  </div>;
}
