'use client';
import {useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {useApi, usePagedApi} from '@/lib/use-api';
import {scene} from '@/lib/characters';
import type {HelpArticleSummary, HelpCategoryPage} from '@/lib/api-contract';
import {SolidIcon, Search01Icon, Cancel01Icon, BookOpen01Icon, ArrowRight01Icon, Clock01Icon} from './SolidIcon';
import {ApiState, MoreResults} from './AccountFrame';
import s from './GuideLibrary.module.css';

/** Soft header colours for the cards; the same category always gets the same one. */
const TONES = ['#DCE9F9', '#F7E9C8', '#D8F0E4', '#EBDDF6'];
const tone = (name: string) => TONES[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TONES.length];

export function GuideLibrary() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const cats = useApi<HelpCategoryPage>('/help/categories?limit=100', false);
  const q = usePagedApi<HelpArticleSummary>(`/help/articles?limit=20${query.trim() ? '&q=' + encodeURIComponent(query.trim()) : ''}${category ? '&categoryId=' + encodeURIComponent(category) : ''}`, false);

  return <>
    <section className={s.hero}>
      <div className={s.copy}>
        <small>Guides</small>
        <h1>A little guidance.<br />A lot of possibility.</h1>
        <p>Practical guides to help you start learning, share your achievements and teach what you know.</p>
        <label className={s.search}>
          <SolidIcon icon={Search01Icon} size={20} />
          <input aria-label="Search guides" placeholder="Search guides, like certificates or live classes" value={query} maxLength={100} onChange={e => setQuery(e.target.value)} />
          {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><SolidIcon icon={Cancel01Icon} size={16} /></button>}
        </label>
      </div>
      <div className={s.art} aria-hidden>
        <span className={`${s.blob} ${s.b1}`} /><span className={`${s.blob} ${s.b2}`} />
        <Image src={scene('learner-python-class')} alt="" width={420} height={380} priority />
      </div>
    </section>

    <div className={s.chips} role="group" aria-label="Guide topics">
      <button aria-pressed={!category} onClick={() => setCategory('')}>All guides</button>
      {cats.data?.data.map(c => <button key={c.id} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.name}</button>)}
    </div>

    {!q.data
      ? (q.loading
        ? <div className={s.grid} aria-busy="true" aria-label="Loading guides">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className={`${s.card} ${s.skeleton}`}><span /><i /><i /></div>)}</div>
        : <ApiState {...q} />)
      : <>
        <div className={s.grid}>
          {q.items.map(g => <Link className={s.card} key={g.id} href={'/guides/' + g.id}>
            <span className={s.top} style={{background: tone(g.category.name)}}>
              <span className={s.icon}><SolidIcon icon={BookOpen01Icon} size={22} /></span>
              <span className={s.tag}>{g.category.name}</span>
            </span>
            <h2>{g.title}</h2>
            <span className={s.meta}><span><SolidIcon icon={Clock01Icon} size={15} /> {g.readMinutes} min read</span><b>Read guide <SolidIcon icon={ArrowRight01Icon} size={16} /></b></span>
          </Link>)}
        </div>
        {!q.items.length && <div className={s.none}>
          <Image src={scene('learner-live-class')} alt="" width={280} height={230} />
          <h3>No guides match that</h3>
          <p>Try a shorter word, or pick another topic above.</p>
        </div>}
        <MoreResults {...q} />
      </>}
  </>;
}
