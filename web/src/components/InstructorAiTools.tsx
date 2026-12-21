'use client';

import { useState } from 'react';
import { apiRequest } from '@/lib/session';
import {
  aiCourseBuilder,
  aiIndexCourseKnowledge,
  formatAiError,
  type AiDraftModule,
} from '@/lib/ai';
import s from './CourseAiAssistant.module.css';

export function AiCourseBuilderCard({
  courseId,
  onApplied,
}: {
  courseId: string;
  onApplied: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rawText, setRawText] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [modules, setModules] = useState<AiDraftModule[]>([]);
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [indexingAll, setIndexingAll] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const generateOutline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rawText.trim().length < 10) {
      setError('Enter at least 10 characters of notes, syllabus, or topic outline.');
      return;
    }
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const res = await aiCourseBuilder(courseId, {
        rawText: rawText.trim().slice(0, 60000),
        targetAudience: targetAudience.trim().slice(0, 300) || undefined,
      });
      setModules(res.modules ?? []);
      setStatus(
        res.modules?.length
          ? `Drafted ${res.modules.length} module${res.modules.length === 1 ? '' : 's'} (draft only). Review below and approve to add them to this course.`
          : 'No modules were returned. Add more detail to your notes and try again.',
      );
    } catch (err) {
      setError(formatAiError(err, 'Could not draft course outline.'));
    } finally {
      setBusy(false);
    }
  };

  const applyOutline = async () => {
    if (!modules.length || applying) return;
    setApplying(true);
    setError('');
    setStatus('');
    let createdModules = 0;
    let createdLessons = 0;
    try {
      for (const mod of modules) {
        const createdMod = await apiRequest<{ id: string }>(
          `/instructor/courses/${courseId}/modules`,
          {
            auth: true,
            method: 'POST',
            body: { title: (mod.title || `Module ${mod.moduleNumber}`).slice(0, 120) },
          },
        );
        createdModules += 1;
        for (const lesson of mod.lessons ?? []) {
          const createdLesson = await apiRequest<{ id: string }>(
            `/instructor/modules/${createdMod.id}/lessons`,
            {
              auth: true,
              method: 'POST',
              body: {
                type: 'video',
                title: (lesson.title || 'Untitled lesson').slice(0, 160),
              },
            },
          );
          createdLessons += 1;
          const notes = [
            ...(lesson.learningGoals ?? []),
            ...(lesson.slidePoints ?? []),
          ]
            .map(n => n.trim())
            .filter(Boolean)
            .slice(0, 6)
            .map(n => n.slice(0, 200));
          if (notes.length > 0 && createdLesson?.id) {
            await apiRequest(`/instructor/lessons/${createdLesson.id}`, {
              auth: true,
              method: 'PATCH',
              body: { boardNotes: notes },
            });
          }
        }
      }
      setStatus(
        `Added ${createdModules} section${createdModules === 1 ? '' : 's'} and ${createdLessons} lesson${createdLessons === 1 ? '' : 's'} to your curriculum.`,
      );
      setModules([]);
      setRawText('');
      onApplied();
    } catch (err) {
      setError(formatAiError(err, 'Could not apply drafted modules.'));
    } finally {
      setApplying(false);
    }
  };

  const indexAllLessons = async () => {
    if (indexingAll) return;
    setIndexingAll(true);
    setError('');
    setStatus('');
    try {
      const res = await aiIndexCourseKnowledge(courseId);
      setStatus(
        `Synced AI tutor knowledge: ${res.ingested} lesson${res.ingested === 1 ? '' : 's'} indexed (${res.chunks} chunks, ${res.removed} removed).`,
      );
    } catch (err) {
      setError(formatAiError(err, 'Could not index course lessons right now.'));
    } finally {
      setIndexingAll(false);
    }
  };

  return (
    <section className={s.root} aria-label="AI curriculum builder" style={{ marginBottom: 20 }}>
      <div className={s.header}>
        <div>
          <span className={s.badge}>AI Studio Copilot</span>
          <h3 className={s.title}>Draft curriculum &amp; sync AI tutor</h3>
          <p className={s.sub}>
            Draft modules from syllabus notes for review, or index all lesson board notes so the learner AI tutor cites them.
          </p>
        </div>
        <div className={s.rowActions}>
          <button
            type="button"
            className={s.btnGhost}
            disabled={indexingAll || busy || applying}
            onClick={indexAllLessons}
          >
            {indexingAll ? 'Indexing…' : 'Index all my lessons'}
          </button>
          <button
            type="button"
            className={s.btnGhost}
            onClick={() => setOpen(v => !v)}
          >
            {open ? 'Hide AI builder' : 'Open AI builder'}
          </button>
        </div>
      </div>

      {!open && (error || status) && (
        <div className={s.panel}>
          {error && <p className={s.error}>{error}</p>}
          {status && <p className={s.notice}>{status}</p>}
        </div>
      )}

      {open && (
        <div className={s.panel}>
          <form className={s.form} onSubmit={generateOutline}>
            <div className={s.field}>
              <label htmlFor={`ai-notes-${courseId}`}>Rough notes or syllabus</label>
              <textarea
                id={`ai-notes-${courseId}`}
                rows={4}
                maxLength={60000}
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                placeholder="Paste topics, module ideas, or an outline (e.g. Week 1: Customer empathy & active listening; Week 2: De-escalation scripts...)"
                required
              />
            </div>
            <div className={s.field}>
              <label htmlFor={`ai-audience-${courseId}`}>Target audience (optional)</label>
              <input
                id={`ai-audience-${courseId}`}
                type="text"
                maxLength={300}
                value={targetAudience}
                onChange={e => setTargetAudience(e.target.value)}
                placeholder="e.g. New support specialists, beginners"
              />
            </div>
            <div className={s.rowActions}>
              <button type="submit" className={s.btn} disabled={busy || applying}>
                {busy ? 'Drafting outline…' : 'Generate module draft'}
              </button>
              {modules.length > 0 && (
                <button
                  type="button"
                  className={s.btn}
                  disabled={applying || busy}
                  onClick={applyOutline}
                >
                  {applying ? 'Adding to course…' : 'Approve & add to course'}
                </button>
              )}
            </div>
          </form>

          {error && <p className={s.error}>{error}</p>}
          {status && <p className={s.notice}>{status}</p>}

          {modules.length > 0 && (
            <div className={s.planList}>
              {modules.map((mod, mIdx) => (
                <div key={`${mod.moduleNumber}-${mIdx}`} className={s.planItem}>
                  <div className={s.planHead}>
                    <strong>
                      Module {mod.moduleNumber}: {mod.title}
                    </strong>
                    <span>{mod.lessons?.length ?? 0} lessons</span>
                  </div>
                  {(mod.lessons ?? []).map((lesson, lIdx) => (
                    <div key={`${lIdx}-${lesson.title}`} style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--line)' }}>
                      <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: '0.88rem' }}>
                        {lIdx + 1}. {lesson.title}
                      </p>
                      {lesson.summary && (
                        <p className={s.sub} style={{ marginBottom: 4 }}>{lesson.summary}</p>
                      )}
                      {lesson.slidePoints?.length > 0 && (
                        <p className={s.sub} style={{ fontSize: '0.78rem' }}>
                          Board notes: {lesson.slidePoints.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function LessonAiKnowledgeCard({
  courseId,
  lessonType,
}: {
  courseId: string;
  lessonType: string;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  // Quiz and assignment lessons cannot be sent to the AI tutor knowledge index.
  if (lessonType === 'quiz' || lessonType === 'assignment') return null;

  const handleSyncAll = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const res = await aiIndexCourseKnowledge(courseId);
      setStatus(
        `Synced board notes across ${res.ingested} lesson${res.ingested === 1 ? '' : 's'} (${res.chunks} chunks).`,
      );
    } catch (err) {
      setError(formatAiError(err, 'Could not sync AI tutor knowledge.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <details style={{ marginTop: 18 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
        AI tutor knowledge sync
      </summary>
      <div className={s.panel} style={{ marginTop: 10, borderRadius: 12 }}>
        <p className={s.sub} style={{ marginBottom: 10 }}>
          Save your lesson board notes above first, then click below to index all course lessons into the AI tutor.
        </p>
        <div className={s.rowActions}>
          <button type="button" className={s.btn} disabled={busy} onClick={handleSyncAll}>
            {busy ? 'Syncing…' : 'Index all my lessons'}
          </button>
        </div>
        {error && <p className={s.error} style={{ marginTop: 8 }}>{error}</p>}
        {status && <p className={s.notice} style={{ marginTop: 8 }}>{status}</p>}
      </div>
    </details>
  );
}
