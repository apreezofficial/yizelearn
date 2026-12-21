'use client';

import { useState } from 'react';
import { apiRequest } from '@/lib/session';
import { webAiApi, type AiDraftModule } from '@/lib/ai';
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
      const res = await webAiApi.courseBuilder({
        course_id: courseId,
        raw_text: rawText.trim(),
        target_audience: targetAudience.trim() || undefined,
      });
      setModules(res.modules ?? []);
      setStatus(
        res.modules?.length
          ? `Drafted ${res.modules.length} module${res.modules.length === 1 ? '' : 's'}. Review below and approve to add them to this course.`
          : 'No modules were returned. Add more detail to your notes and try again.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not draft course outline.');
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
            body: { title: (mod.title || `Module ${mod.module_number}`).slice(0, 120) },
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
            ...(lesson.learning_goals ?? []),
            ...(lesson.slide_points ?? []),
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
      setError(err instanceof Error ? err.message : 'Could not apply drafted modules.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <section className={s.root} aria-label="AI curriculum builder" style={{ marginBottom: 20 }}>
      <div className={s.header}>
        <div>
          <span className={s.badge}>AI Studio Copilot</span>
          <h3 className={s.title}>Draft curriculum from notes</h3>
          <p className={s.sub}>
            Paste rough syllabus notes or topics. AI structures modules, lessons, learning goals, and board notes for your review.
          </p>
        </div>
        <button
          type="button"
          className={s.btnGhost}
          onClick={() => setOpen(v => !v)}
        >
          {open ? 'Hide AI builder' : 'Open AI builder'}
        </button>
      </div>

      {open && (
        <div className={s.panel}>
          <form className={s.form} onSubmit={generateOutline}>
            <div className={s.field}>
              <label htmlFor={`ai-notes-${courseId}`}>Rough notes or syllabus</label>
              <textarea
                id={`ai-notes-${courseId}`}
                rows={4}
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
                <div key={`${mod.module_number}-${mIdx}`} className={s.planItem}>
                  <div className={s.planHead}>
                    <strong>
                      Module {mod.module_number}: {mod.title}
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
                      {lesson.slide_points?.length > 0 && (
                        <p className={s.sub} style={{ fontSize: '0.78rem' }}>
                          Board notes: {lesson.slide_points.join(' · ')}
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
  lessonId,
  lessonTitle,
  boardNotes,
}: {
  courseId: string;
  lessonId: string;
  lessonTitle: string;
  boardNotes: string[];
}) {
  const [text, setText] = useState(boardNotes.join('\n'));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const handleIngest = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Add transcript or lesson notes before indexing.');
      return;
    }
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const res = await webAiApi.ingest({
        course_id: courseId,
        doc_id: lessonId,
        lesson_title: lessonTitle,
        text: trimmed,
        metadata: { source: 'instructor-studio-web' },
      });
      setStatus(`Indexed ${res.chunks_created} knowledge chunk${res.chunks_created === 1 ? '' : 's'} for the course AI tutor.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not index lesson text.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const res = await webAiApi.removeIngest(courseId, lessonId);
      setStatus(
        res.status === 'deleted'
          ? 'Removed this lesson from the AI tutor knowledge base.'
          : 'No indexed entry found for this lesson.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove AI index.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <details style={{ marginTop: 18 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
        AI tutor knowledge indexing
      </summary>
      <div className={s.panel} style={{ marginTop: 10, borderRadius: 12 }}>
        <p className={s.sub} style={{ marginBottom: 10 }}>
          Index this lesson&apos;s transcript, reading, or notes so the learner AI tutor cites it accurately.
        </p>
        <div className={s.field}>
          <label htmlFor={`ai-ingest-${lessonId}`}>Lesson text / transcript</label>
          <textarea
            id={`ai-ingest-${lessonId}`}
            rows={4}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste the lecture transcript, reading text, or key concepts for this lesson..."
          />
        </div>
        <div className={s.rowActions} style={{ marginTop: 10 }}>
          <button type="button" className={s.btn} disabled={busy} onClick={handleIngest}>
            {busy ? 'Working…' : 'Index for AI tutor'}
          </button>
          <button type="button" className={s.btnGhost} disabled={busy} onClick={handleRemove}>
            Remove from AI index
          </button>
        </div>
        {error && <p className={s.error} style={{ marginTop: 8 }}>{error}</p>}
        {status && <p className={s.notice} style={{ marginTop: 8 }}>{status}</p>}
      </div>
    </details>
  );
}
