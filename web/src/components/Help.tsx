'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassIcon, XMarkIcon, ArrowRightIcon, BookOpenIcon, LifebuoyIcon } from '@heroicons/react/20/solid';
import { useApi } from '@/lib/use-api';
import type { HelpArticleSummaryPage } from '@/lib/api-contract';
import s from './Help.module.css';

const QUICK_TOPICS = ['Courses', 'Payments', 'Certificates', 'Account'];

export function Help() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const q = useApi<HelpArticleSummaryPage>(
    open
      ? `/help/articles?limit=6${
          text.trim()
            ? '&q=' + encodeURIComponent(text.trim())
            : '&popular=true'
        }`
      : null,
    false,
  );

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener('yz-help-open', show);
    return () => window.removeEventListener('yz-help-open', show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (path === '/checkout') return null;

  const articles = q.data?.data ?? [];

  return (
    <div className={s.root}>
      {open && (
        <section className={s.panel} role="dialog" aria-label="Help centre">
          <header className={s.head}>
            <span className={s.orb} aria-hidden="true" />
            <div className={s.headCopy}>
              <strong>Help centre</strong>
              <span>Guides, answers &amp; support</span>
            </div>
            <button
              type="button"
              className={s.closeBtn}
              onClick={() => setOpen(false)}
              aria-label="Close help centre"
            >
              <XMarkIcon />
            </button>
          </header>

          <div className={s.searchWrap}>
            <div className={s.searchBox}>
              <MagnifyingGlassIcon className={s.searchIcon} aria-hidden="true" />
              <input
                ref={inputRef}
                value={text}
                onChange={e => setText(e.target.value)}
                maxLength={100}
                aria-label="Search help articles"
                placeholder="Search courses, payments, certificates…"
              />
              {text && (
                <button
                  type="button"
                  className={s.clearBtn}
                  onClick={() => setText('')}
                  aria-label="Clear search"
                >
                  <XMarkIcon />
                </button>
              )}
            </div>
            <div className={s.topics} role="group" aria-label="Quick help topics">
              {QUICK_TOPICS.map(topic => {
                const active = text.trim().toLowerCase() === topic.toLowerCase();
                return (
                  <button
                    key={topic}
                    type="button"
                    className={active ? s.topicActive : s.topic}
                    onClick={() => setText(active ? '' : topic)}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={s.body}>
            <p className={s.sectionLabel}>
              {text.trim() ? `Results for “${text.trim()}”` : 'Popular guides'}
            </p>

            {q.loading && (
              <div className={s.skeletonList} aria-busy="true">
                <div className={s.skeleton} />
                <div className={s.skeleton} />
                <div className={s.skeleton} />
              </div>
            )}

            {!q.loading && q.error && (
              <div className={s.notice} role="alert">
                <strong>Help articles are unavailable right now.</strong>
                <p>You can still reach our support team directly below.</p>
              </div>
            )}

            {!q.loading && !q.error && articles.length > 0 && (
              <ul className={s.list}>
                {articles.map(a => (
                  <li key={a.id}>
                    <Link
                      href={`/guides/${a.id}`}
                      className={s.articleCard}
                      onClick={() => setOpen(false)}
                    >
                      <div className={s.articleCopy}>
                        {a.category?.name && (
                          <span className={s.articleTag}>{a.category.name}</span>
                        )}
                        <strong>{a.title}</strong>
                        {a.readMinutes ? (
                          <small>{a.readMinutes} min read</small>
                        ) : null}
                      </div>
                      <ArrowRightIcon className={s.articleArrow} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {!q.loading && !q.error && q.data && articles.length === 0 && (
              <div className={s.notice}>
                <strong>No matching articles found.</strong>
                <p>Try a shorter keyword or reach out to our support team.</p>
              </div>
            )}
          </div>

          <footer className={s.foot}>
            <Link
              href="/guides"
              className={s.footBtn}
              onClick={() => setOpen(false)}
            >
              <BookOpenIcon aria-hidden="true" />
              All guides
            </Link>
            <Link
              href="/contact"
              className={s.footBtnPrimary}
              onClick={() => setOpen(false)}
            >
              <LifebuoyIcon aria-hidden="true" />
              Contact support
            </Link>
          </footer>
        </section>
      )}

      <button
        type="button"
        className={open ? s.closeFab : s.fab}
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close help' : 'Need help?'}
        aria-expanded={open}
      >
        {open ? (
          <XMarkIcon className={s.closeFabIcon} />
        ) : (
          <>
            <span className={s.orbSmall} aria-hidden="true" />
            <span className={s.fabLabel}>Need help?</span>
          </>
        )}
      </button>
    </div>
  );
}
