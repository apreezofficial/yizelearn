'use client';

import { useState } from 'react';
import { SparklesIcon, XMarkIcon } from '@heroicons/react/24/solid';
import {
  webAiApi,
  type AiChatMessage,
  type AiCitation,
  type AiDraftAction,
  type AiPracticeItem,
  type AiStudySession,
} from '@/lib/ai';
import { useSession } from '@/lib/session';
import s from './CourseAiAssistant.module.css';

type Tab = 'chat' | 'practice' | 'study-plan';

type ChatEntry = AiChatMessage & {
  citations?: AiCitation[];
  draftAction?: AiDraftAction | null;
  handoff?: boolean;
  handoffReason?: string | null;
};

export function CourseAiAssistant({
  courseId,
  courseTitle,
  defaultTopic,
}: {
  courseId: string;
  courseTitle: string;
  defaultTopic?: string;
}) {
  const session = useSession();
  const userId = session?.user?.id ?? 'guest-learner';
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('chat');

  // Chat state
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [prompt, setPrompt] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');

  // Practice state
  const [topic, setTopic] = useState(defaultTopic || courseTitle);
  const [weakAreas, setWeakAreas] = useState('');
  const [count, setCount] = useState(5);
  const [practiceItems, setPracticeItems] = useState<AiPracticeItem[]>([]);
  const [selectedOpts, setSelectedOpts] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [practiceBusy, setPracticeBusy] = useState(false);
  const [practiceError, setPracticeError] = useState('');

  // Study Plan state
  const [goal, setGoal] = useState(`Master ${courseTitle}`);
  const [deadline, setDeadline] = useState('2026-12-31');
  const [hoursPerWeek, setHoursPerWeek] = useState(5);
  const [sessions, setSessions] = useState<AiStudySession[]>([]);
  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState('');

  const sendChat = async (textOverride?: string) => {
    const text = (textOverride ?? prompt).trim();
    if (!text || chatBusy) return;
    setChatError('');
    const history: AiChatMessage[] = messages.map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    if (!textOverride) setPrompt('');
    setChatBusy(true);
    try {
      const res = await webAiApi.chat({
        user_id: userId,
        role: 'learner',
        course_id: courseId,
        message: text,
        history,
      });
      if (res.skipped_reason) {
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content:
              res.skipped_reason === 'human_taken_over'
                ? 'An instructor has taken over this thread and will reply directly.'
                : 'AI assistance is currently disabled for this session.',
          },
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content: res.reply || 'I could not generate a response.',
            citations: res.citations,
            draftAction: res.draft_action,
            handoff: res.handoff,
            handoffReason: res.handoff_reason,
          },
        ]);
      }
    } catch (e) {
      setChatError(e instanceof Error ? e.message : 'Could not reach AI tutor.');
    } finally {
      setChatBusy(false);
    }
  };

  const generatePractice = async (topicOverride?: string) => {
    const targetTopic = (topicOverride ?? topic).trim() || courseTitle;
    setPracticeBusy(true);
    setPracticeError('');
    try {
      const res = await webAiApi.practice({
        course_id: courseId,
        topic: targetTopic,
        weak_areas: weakAreas
          .split(',')
          .map(x => x.trim())
          .filter(Boolean),
        question_count: Math.max(1, Math.min(20, count)),
      });
      setPracticeItems(res.items);
      setSelectedOpts({});
      setRevealed({});
    } catch (e) {
      setPracticeError(e instanceof Error ? e.message : 'Could not generate practice questions.');
    } finally {
      setPracticeBusy(false);
    }
  };

  const generatePlan = async () => {
    if (!goal.trim() || !deadline.trim() || planBusy) return;
    setPlanBusy(true);
    setPlanError('');
    try {
      const res = await webAiApi.studyPlan({
        user_id: userId,
        course_id: courseId,
        goal: goal.trim(),
        deadline,
        free_hours_per_week: Math.max(1, Math.min(168, hoursPerWeek)),
      });
      setSessions(res.weekly_schedule);
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : 'Could not generate study plan.');
    } finally {
      setPlanBusy(false);
    }
  };

  const runDraftAction = (act: AiDraftAction) => {
    if (act.action_type === 'generate_practice') {
      const suggested = typeof act.payload?.topic === 'string' ? act.payload.topic : topic;
      setTopic(suggested);
      setTab('practice');
      void generatePractice(suggested);
    } else if (act.action_type === 'propose_study_plan') {
      setTab('study-plan');
    }
  };

  return (
    <div className={s.floatingAnchor}>
      {open && (
        <section className={s.drawer} aria-label="AI Learning Assistant">
          <div className={s.header}>
            <div className={s.titleRow}>
              <span className={s.badge}>AI Tutor</span>
              <strong style={{ fontSize: 13 }}>{courseTitle}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div className={s.tabs} role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'chat'}
                  className={`${s.tab} ${tab === 'chat' ? s.tabOn : ''}`}
                  onClick={() => setTab('chat')}>
                  Ask tutor
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'practice'}
                  className={`${s.tab} ${tab === 'practice' ? s.tabOn : ''}`}
                  onClick={() => setTab('practice')}>
                  Practice lab
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'study-plan'}
                  className={`${s.tab} ${tab === 'study-plan' ? s.tabOn : ''}`}
                  onClick={() => setTab('study-plan')}>
                  Study plan
                </button>
              </div>
              <button
                type="button"
                className={s.closeDrawer}
                onClick={() => setOpen(false)}
                aria-label="Close AI assistant">
                <XMarkIcon width={16} height={16} />
              </button>
            </div>
          </div>

          <div className={s.body}>
        {tab === 'chat' && (
          <>
            <div className={s.chatList}>
              {messages.length === 0 ? (
                <div className={`${s.msg} ${s.msgAssistant}`}>
                  Ask any question about <strong>{courseTitle}</strong> — I answer from course materials and can create practice quizzes or a study schedule.
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div key={idx} className={`${s.msg} ${m.role === 'user' ? s.msgUser : s.msgAssistant}`}>
                    <div>{m.content}</div>
                    {m.citations && m.citations.length > 0 && (
                      <div className={s.citations}>
                        {m.citations.map((c, ci) => (
                          <div key={ci} className={s.citation}>
                            <strong>Source: {c.lesson_title}</strong>
                            <span>{c.snippet}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {m.handoff && (
                      <div className={s.citations}>
                        <div className={s.citation}>
                          <strong>Instructor handoff suggested</strong>
                          <span>{m.handoffReason || 'Consider reaching out in course discussions or support.'}</span>
                        </div>
                      </div>
                    )}
                    {m.draftAction && m.draftAction.action_type !== 'escalate_to_human' && (
                      <div className={s.actionRow}>
                        <button type="button" className={s.actionBtn} onClick={() => runDraftAction(m.draftAction!)}>
                          {m.draftAction.action_type === 'generate_practice'
                            ? 'Open Practice Lab'
                            : 'Open Study Plan'}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            <form
              className={s.formRow}
              onSubmit={e => {
                e.preventDefault();
                void sendChat();
              }}>
              <input
                className={s.input}
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="Ask a question about this course…"
              />
              <button className={s.primaryBtn} disabled={chatBusy || !prompt.trim()}>
                {chatBusy ? 'Thinking…' : 'Ask'}
              </button>
            </form>
            {chatError && <p className={s.error}>{chatError}</p>}
          </>
        )}

        {tab === 'practice' && (
          <>
            <div className={s.grid}>
              <label className={s.fieldLabel}>
                Topic
                <input className={s.input} value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Core concepts" />
              </label>
              <label className={s.fieldLabel}>
                Weak areas (comma separated)
                <input className={s.input} value={weakAreas} onChange={e => setWeakAreas(e.target.value)} placeholder="Optional" />
              </label>
              <label className={s.fieldLabel}>
                Questions (1–20)
                <input
                  className={s.input}
                  type="number"
                  min={1}
                  max={20}
                  value={count}
                  onChange={e => setCount(Number(e.target.value) || 5)}
                />
              </label>
            </div>
            <button type="button" className={s.primaryBtn} disabled={practiceBusy} onClick={() => void generatePractice()}>
              {practiceBusy ? 'Generating…' : 'Generate ungraded practice'}
            </button>
            {practiceError && <p className={s.error}>{practiceError}</p>}
            {practiceItems.length > 0 && (
              <div className={s.cards}>
                {practiceItems.map((item, i) => {
                  const chosen = selectedOpts[i];
                  const showAns = !!revealed[i] || !!chosen;
                  return (
                    <div key={i} className={s.itemCard}>
                      <span className={s.itemType}>{item.item_type.replace('_', ' ')}{item.source_lesson ? ` · ${item.source_lesson}` : ''}</span>
                      <p className={s.itemQuestion}>{item.question}</p>
                      {item.options && item.options.length > 0 && (
                        <div className={s.options}>
                          {item.options.map((opt, oi) => {
                            const isSelected = chosen === opt;
                            const isRight = opt === item.answer;
                            const cls = isSelected
                              ? isRight
                                ? `${s.optionBtn} ${s.optionBtnCorrect}`
                                : `${s.optionBtn} ${s.optionBtnWrong}`
                              : showAns && isRight
                                ? `${s.optionBtn} ${s.optionBtnCorrect}`
                                : s.optionBtn;
                            return (
                              <button
                                key={oi}
                                type="button"
                                className={cls}
                                onClick={() => setSelectedOpts(prev => ({ ...prev, [i]: opt }))}>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {!showAns ? (
                        <button type="button" className={s.actionBtn} onClick={() => setRevealed(prev => ({ ...prev, [i]: true }))}>
                          Reveal answer
                        </button>
                      ) : (
                        <div className={s.answerBox}>
                          <strong>Answer: {item.answer}</strong>
                          <div>{item.explanation}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'study-plan' && (
          <>
            <div className={s.grid}>
              <label className={s.fieldLabel}>
                Learning goal
                <input className={s.input} value={goal} onChange={e => setGoal(e.target.value)} placeholder="Finish all modules" />
              </label>
              <label className={s.fieldLabel}>
                Target deadline
                <input className={s.input} type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
              </label>
              <label className={s.fieldLabel}>
                Hours per week
                <input
                  className={s.input}
                  type="number"
                  min={1}
                  max={168}
                  value={hoursPerWeek}
                  onChange={e => setHoursPerWeek(Number(e.target.value) || 4)}
                />
              </label>
            </div>
            <button type="button" className={s.primaryBtn} disabled={planBusy || !goal.trim()} onClick={() => void generatePlan()}>
              {planBusy ? 'Planning…' : 'Build weekly study plan'}
            </button>
            {planError && <p className={s.error}>{planError}</p>}
            {sessions.length > 0 && (
              <div className={s.planGrid}>
                {sessions.map((sess, i) => (
                  <div key={i} className={s.planCard}>
                    <div className={s.planHead}>
                      <span>{sess.day}</span>
                      <span>{sess.duration_minutes} min</span>
                    </div>
                    <strong style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>{sess.focus_topic}</strong>
                    <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>{sess.task_summary}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
        </section>
      )}

      <button
        type="button"
        className={s.aiFab}
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close AI tutor' : 'Open AI tutor'}
        aria-expanded={open}>
        {open ? <XMarkIcon width={22} height={22} /> : <SparklesIcon width={24} height={24} />}
      </button>
    </div>
  );
}
