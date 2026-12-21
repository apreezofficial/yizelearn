'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassIcon, XMarkIcon, ArrowRightIcon, BookOpenIcon, LifebuoyIcon, PaperAirplaneIcon, SparklesIcon } from '@heroicons/react/20/solid';
import { aiChat, formatAiError, isAiAccessHidden, type AiChatMessage } from '@/lib/ai';
import { useSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';
import type { HelpArticleSummaryPage } from '@/lib/api-contract';
import s from './Help.module.css';

const QUICK_TOPICS = ['Courses', 'Payments', 'Certificates', 'Account'];
const AI_STARTERS = ['Summarize this course', 'What should I study first?', 'Give me a quick recap'];

export function Help() {
  const path = usePathname();
  const session = useSession();
  const courseMatch = path?.match(/^\/(?:courses|dashboard\/courses)\/([^/?#]+)/);
  const courseId = courseMatch?.[1] ?? '';
  const [open, setOpen] = useState(false);
  const [aiHidden, setAiHidden] = useState(false);
  const [mode, setMode] = useState<'ai' | 'guides'>('guides');
  const [text, setText] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const aiInputRef = useRef<HTMLInputElement>(null);

  const canUseAi = Boolean(session?.user && courseId && !aiHidden);

  useEffect(() => {
    setAiHidden(false);
    setAiMessages([]);
    setAiError('');
    setMode(session?.user && courseId ? 'ai' : 'guides');
  }, [courseId, session?.user]);

  const q = useApi<HelpArticleSummaryPage>(
    open && (!canUseAi || mode === 'guides')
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
    const timer = setTimeout(() => {
      if (canUseAi && mode === 'ai') aiInputRef.current?.focus();
      else inputRef.current?.focus();
    }, 60);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, mode, canUseAi]);

  if (path === '/checkout') return null;

  const articles = q.data?.data ?? [];

  const sendAi = async (override?: string) => {
    if (!canUseAi || !courseId) return;
    const msg = (override ?? aiPrompt).trim().slice(0, 4000);
    if (!msg || aiBusy) return;
    setAiError('');
    const history = aiMessages.slice(-10);
    setAiMessages(prev => [...prev, { role: 'user', content: msg }]);
    if (!override) setAiPrompt('');
    setAiBusy(true);
    try {
      const res = await aiChat(courseId, { message: msg, history });
      setAiMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply ?? 'I could not generate a reply right now. You can switch to Help guides or contact support below.',
        },
      ]);
    } catch (err) {
      if (isAiAccessHidden(err)) {
        setAiHidden(true);
        setMode('guides');
        return;
      }
      setAiError(formatAiError(err));
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className={s.root}>
      {open && (
        <section className={s.panel} role="dialog" aria-label="Help centre">
          <header className={s.head}>
            <span className={s.orb} aria-hidden="true" />
            <div className={s.headCopy}>
              <strong>{canUseAi && mode === 'ai' ? 'Course AI & Help' : 'Help centre'}</strong>
              <span>{canUseAi && mode === 'ai' ? 'Answers from this course' : 'Guides, answers & support'}</span>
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

          {canUseAi && (
            <div className={s.modeBar} role="tablist" aria-label="Help options">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'ai'}
                className={mode === 'ai' ? s.modeTabActive : s.modeTab}
                onClick={() => setMode('ai')}
              >
                <SparklesIcon aria-hidden="true" />
                Ask AI
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'guides'}
                className={mode === 'guides' ? s.modeTabActive : s.modeTab}
                onClick={() => setMode('guides')}
              >
                <BookOpenIcon aria-hidden="true" />
                Help guides
              </button>
            </div>
          )}

          {canUseAi && mode === 'ai' ? (
            <div className={s.aiWrap}>
              <div className={s.aiMessages}>
                {aiMessages.length === 0 ? (
                  <div className={s.aiWelcome}>
                    <p>Ask a question about this course and I will answer from its lessons.</p>
                    <div className={s.topics}>
                      {AI_STARTERS.map(qText => (
                        <button
                          key={qText}
                          type="button"
                          className={s.topic}
                          onClick={() => void sendAi(qText)}
                        >
                          {qText}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  aiMessages.map((m, idx) => (
                    <div key={idx} className={m.role === 'user' ? s.aiMsgUser : s.aiMsgBot}>
                      {m.content}
                    </div>
                  ))
                )}
                {aiBusy && <div className={s.aiTyping}>Thinking…</div>}
                {aiError && <p className={s.aiErr}>{aiError}</p>}
              </div>

              <form
                className={s.aiForm}
                onSubmit={e => {
                  e.preventDefault();
                  void sendAi();
                }}
              >
                <input
                  ref={aiInputRef}
                  value={aiPrompt}
                  maxLength={4000}
                  onChange={e => setAiPrompt(e.target.value)}
                  placeholder="Ask about this course…"
                  aria-label="Ask AI"
                />
                <button type="submit" disabled={aiBusy || !aiPrompt.trim()} aria-label="Send message">
                  <PaperAirplaneIcon />
                </button>
              </form>
            </div>
          ) : (
            <>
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
            </>
          )}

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
