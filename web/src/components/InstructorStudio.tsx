'use client';
import {GoBack, GoRight} from '@/components/Glyph';
import {words} from '@/lib/format';
import Link from 'next/link';
import {CustomSelect} from './CustomSelect';
import { useEffect, useRef, useState } from 'react';
import { ApiProblem, apiRequest } from '@/lib/session';
import { useApi, usePagedApi } from '@/lib/use-api';
import { uploadFile } from '@/lib/uploads';
import type {
  InstructorCourse,
  InstructorCoursePatchRequest,
  CurriculumAuthoring,
  LessonAuthoring,
  LessonType,
  PublishChecklist,
  Pricing,
  UploadPurpose,
  Category,
  AppConfig,
} from '@/lib/api-contract';
import { ApiState, MoreResults } from './AccountFrame';
import { WorkspaceIcon } from './WorkspaceIcon';
import { QuizEditor, AssignmentEditor } from './InstructorAssessments';
import { AiCourseBuilderCard, LessonAiKnowledgeCard } from './InstructorAiTools';
import s from './InstructorStudio.module.css';
import ws from './Workspace.module.css';

function formatStudioError(e: unknown, fallback: string) {
  if (e instanceof ApiProblem) {
    const entries = Object.entries(e.fields ?? {});
    if (entries.length) {
      return entries.map(([k, v]) => `${k.replaceAll('.', ' › ')}: ${v}`).join(' · ');
    }
    return e.message;
  }
  return e instanceof Error ? e.message : fallback;
}

type Tab = 'basics' | 'curriculum' | 'thumbnail' | 'pricing' | 'publish';
const setupSteps: {key: Tab; title: string; icon: string; help: string}[] = [
  {key: 'basics', title: 'Course details', icon: 'edit', help: 'Tell learners who this course is for, what they will learn and which category it belongs to. Save your details before continuing.'},
  {key: 'curriculum', title: 'Lessons & activities', icon: 'book', help: 'Create a section (module), add lessons inside it, then open each lesson to upload content or build its quiz/assignment. Save each lesson.'},
  {key: 'thumbnail', title: 'Cover image', icon: 'award', help: 'Choose a clear image for the catalogue. Wait for upload processing and attach it to your course before moving on.'},
  {key: 'pricing', title: 'Price', icon: 'credit-card', help: 'Choose your currency and price. Enter zero for a free course. Discounts are optional; save pricing before continuing.'},
  {key: 'publish', title: 'Review & submit', icon: 'check', help: 'Check the server’s readiness list. Fix each missing item, then submit your course to the team for review.'},
];
export function InstructorStudio({
  course,
  reload,
}: {
  course: InstructorCourse;
  reload: () => void;
}) {
  const [tab, setTab] = useState<Tab>('basics');
  const [visited,setVisited]=useState<Tab[]>(['basics']);
  const [helpOpen, setHelpOpen] = useState(false);
  const go=(next:Tab)=>{setTab(next);setHelpOpen(false);setVisited(items=>items.includes(next)?items:[...items,next]);};
  const index=setupSteps.findIndex(step=>step.key===tab);
  const heading=useRef<HTMLHeadingElement>(null);
  const move=(next:Tab)=>{go(next);requestAnimationFrame(()=>{heading.current?.focus();heading.current?.scrollIntoView({block:'start',behavior:'auto'});});};
  const statusTone =
    course.status === 'published'
      ? s.statusPublished
      : course.status === 'in_review'
      ? s.statusReview
      : course.status === 'changes_requested'
      ? s.statusChanges
      : s.statusDraft;
  return (
    <div className={s.studio}>
      <section className={s.statusBar} aria-label="Course studio status">
        <div className={s.statusInfo}>
          <span className={`${s.statusPill} ${statusTone}`}>
            {course.status.replaceAll('_', ' ')}
          </span>
          <p>
            Work through each step below, save your changes, then submit for
            publication review.
          </p>
        </div>
        {tab !== 'publish' && (
          <button
            type="button"
            className={s.quiet}
            onClick={() => move('publish')}
          >
            Check readiness<GoRight />
          </button>
        )}
      </section>
      {course.reviewNote && (
        <div className={s.reviewBanner} role="status">
          <strong>Review feedback</strong>
          <p>{course.reviewNote}</p>
        </div>
      )}
      <div className={s.stepsBar}>
        <nav className={s.steps} aria-label="Course setup steps">
          {setupSteps.map(step => (
            <button
              type="button"
              key={step.key}
              aria-current={tab === step.key ? 'step' : undefined}
              onClick={() => move(step.key)}
            >
              <WorkspaceIcon kind={step.icon} />
              <strong>{step.title}</strong>
            </button>
          ))}
        </nav>
        {index < setupSteps.length - 1 && (
          <button
            type="button"
            className="primary"
            onClick={() => move(setupSteps[index + 1].key)}
          >
            Next step<GoRight />
          </button>
        )}
      </div>
      <section className={s.stepCard}>
        <header className={s.stepHeader}>
          <div className={s.stepTitleRow}>
            <p className={s.stepLabel}>
              STEP {index + 1} OF {setupSteps.length}
            </p>
            <div className={s.titleWithHelp}>
              <h2 ref={heading} tabIndex={-1}>
                {setupSteps[index].title}
              </h2>
              <button
                type="button"
                className={s.helpBtn}
                aria-label="Step help"
                aria-expanded={helpOpen}
                onClick={() => setHelpOpen(o => !o)}
              >
                ?
              </button>
              {helpOpen && (
                <div className={s.helpPopover} role="status">
                  {setupSteps[index].help}
                </div>
              )}
            </div>
          </div>
          <small className={s.draftNote}>
            Save each section before moving on.
          </small>
        </header>
        <div hidden={tab !== 'basics'}>
          {visited.includes('basics') && (
            <Basics key={course.id} course={course} reload={reload} />
          )}
        </div>
        <div hidden={tab !== 'curriculum'}>
          {visited.includes('curriculum') && (
            <Curriculum courseId={course.id} />
          )}
        </div>
        <div hidden={tab !== 'thumbnail'}>
          {visited.includes('thumbnail') && (
            <section className={s.thumbnailPane}>
              {course.thumbnailUrl && (
                <div className={s.thumbPreview}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={course.thumbnailUrl}
                    alt={`${course.title} cover preview`}
                  />
                  <span>Current course cover image</span>
                </div>
              )}
              <UploadControl
                purpose="course_thumbnail"
                resourceId={course.id}
                onAttach={async id => {
                  await apiRequest(`/instructor/courses/${course.id}/thumbnail`, {
                    auth: true,
                    method: 'PUT',
                    body: { uploadId: id },
                  });
                  reload();
                }}
              />
            </section>
          )}
        </div>
        <div hidden={tab !== 'pricing'}>
          {visited.includes('pricing') && (
            <PricingPanel courseId={course.id} />
          )}
        </div>
        {tab === 'publish' && (
          <Publishing course={course} reload={reload} go={move} />
        )}
      </section>
      <footer className={s.stepFooter}>
        <button
          type="button"
          className={s.quiet}
          disabled={index === 0}
          onClick={() => move(setupSteps[index - 1].key)}
        >
          <GoBack />Previous step
        </button>
        <span>
          Step {index + 1} of {setupSteps.length}
        </span>
        {index < setupSteps.length - 1 && (
          <button
            type="button"
            className="primary"
            onClick={() => move(setupSteps[index + 1].key)}
          >
            Continue to {setupSteps[index + 1].title.toLowerCase()}<GoRight />
          </button>
        )}
      </footer>
    </div>
  );
}
function Basics({
  course,
  reload,
}: {
  course: InstructorCourse;
  reload: () => void;
}) {
  const cats = usePagedApi<Category>('/categories?limit=100', false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState<string>(course.level ?? 'beginner');
  return (
    <form
      className="support-form"
      onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setMessage('');
        try {
          const body: InstructorCoursePatchRequest = {
            title: String(f.get('title')).trim(),
            subtitle: String(f.get('subtitle')).trim() || null,
            summary: String(f.get('summary')).trim() || null,
            about: String(f.get('about')).trim() || null,
            language: String(f.get('language')),
            learnPoints: String(f.get('points'))
              .split('\n')
              .map(x => x.trim())
              .filter(Boolean),
          };
          if (
            body.learnPoints!.length > 8 ||
            body.learnPoints!.some(x => x.length < 3 || x.length > 120)
          )
            throw new Error(
              'Add up to 8 learning outcomes, each between 3 and 120 characters.',
            );
          const level = String(f.get('level'));
          if (level)
            body.level = level as InstructorCoursePatchRequest['level'];
          const category = String(f.get('category'));
          if (category) body.categoryId = category;
          await apiRequest(`/instructor/courses/${course.id}`, {
            auth: true,
            method: 'PATCH',
            body,
          });
          reload();
          setMessage('Course details saved.');
        } catch (e) {
          setMessage(
            e instanceof Error ? e.message : 'Could not save course details.',
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className={s.two}>
        <label>
          Course title
          <input
            name="title"
            required
            minLength={3}
            maxLength={120}
            defaultValue={course.title}
          />
        </label>
        <label>
          Subtitle
          <input
            name="subtitle"
            maxLength={160}
            defaultValue={course.subtitle ?? ''}
          />
        </label>
      </div>
      <div className={s.two}>
        <label>
          Short summary
          <textarea
            name="summary"
            rows={4}
            maxLength={300}
            defaultValue={course.summary ?? ''}
          />
        </label>
        <label>
          About this course
          <textarea
            name="about"
            rows={4}
            maxLength={5000}
            defaultValue={course.about ?? ''}
          />
        </label>
      </div>
      <div className={s.two}>
        <div>
          <span className={s.fieldLabel}>Difficulty</span>
          <input type="hidden" name="level" value={level} />
          <div className={s.levelPills} role="radiogroup" aria-label="Difficulty">
            {(['beginner', 'intermediate', 'advanced'] as const).map(lv => (
              <button
                key={lv}
                type="button"
                role="radio"
                aria-checked={level === lv}
                className={`${s.levelPill} ${level === lv ? s.levelPillOn : ''}`}
                onClick={() => setLevel(lv)}
              >
                {lv.charAt(0).toUpperCase() + lv.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <label>
          Language
          <CustomSelect name="language" defaultValue={course.language || 'en'}>
            {[
              ['en', 'English (en)'],
              ['fr', 'French (fr)'],
              ['es', 'Spanish (es)'],
              ['pt', 'Portuguese (pt)'],
              ['ar', 'Arabic (ar)'],
              ['yo', 'Yoruba (yo)'],
              ['ig', 'Igbo (ig)'],
              ['ha', 'Hausa (ha)'],
              ...(course.language && !['en', 'fr', 'es', 'pt', 'ar', 'yo', 'ig', 'ha'].includes(course.language)
                ? [[course.language, course.language]]
                : []),
            ].map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </CustomSelect>
        </label>
      </div>
      <label>
        Category
        <CustomSelect name="category" defaultValue={course.category?.id ?? ''}>
          <option value="">Choose a category</option>
          {course.category &&
            !cats.items.some(c => c.id === course.category?.id) && (
              <option value={course.category.id}>{course.category.name}</option>
            )}
          {cats.items.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </CustomSelect>
      </label>
      {cats.error && <ApiState {...cats} />}
      <MoreResults {...cats} />
      <label>
        Learning outcomes · one per line
        <textarea
          name="points"
          rows={5}
          defaultValue={course.learnPoints.join('\n')}
        />
      </label>
      <p className={s.hint}>
        Up to 8 outcomes, between 3 and 120 characters each.
      </p>
      <button disabled={busy}>
        {busy ? 'Saving…' : 'Save course details'}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
function Curriculum({ courseId }: { courseId: string }) {
  const q = useApi<CurriculumAuthoring>(
    `/instructor/courses/${courseId}/curriculum`,
    true, true,
  );
  const [open, setOpen] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // a replacement counts as converting until the server swaps it in, which is after its first quality already plays
  const converting = q.data?.modules.some(m => m.lessons.some(l => (l.pendingVideo && l.pendingVideo.processingStatus !== 'failed') || l.video?.processingStatus === 'pending' || l.video?.processingStatus === 'processing'));
  const refresh = q.reload;
  useEffect(() => {
    if (!converting) return;
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, [converting, refresh]);
  async function run(job: () => Promise<unknown>) {
    setBusy(true);
    setMessage('');
    try {
      await job();
      q.reload();
      setMessage('Curriculum updated.');
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : 'Could not update curriculum.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h2>Build your curriculum</h2>
      <div className={s.guideCard}><strong>Start with one section and one lesson.</strong><ol><li>Add a section below, for example “Getting started”.</li><li>Inside that section, add a lesson and choose its content type.</li><li>Open the lesson, add its content and save it. Videos are converted after they upload; you can keep working meanwhile.</li><li>Repeat for the rest of your course, then check Review &amp; submit.</li></ol></div>
      <p>
        Organize modules, add lessons and prepare their content before
        publishing.
      </p>
      <AiCourseBuilderCard courseId={courseId} onApplied={q.reload} />
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          {!q.data.modules.length && (
            <p>No sections yet. Give your first section a name below, then add a lesson inside it.</p>
          )}
          {q.data.modules.map((m, index) => (
            <div key={m.id} className={s.module}>
              <div className={s.moduleHead}>
                <h3>
                  {index + 1}. {m.title}
                </h3>
                <div className={s.actions}>
                  <button
                    className={s.quiet}
                    disabled={busy}
                    onClick={() => {
                      const title = window.prompt('New name for this section', m.title)?.trim();
                      if (title && title !== m.title) run(() => apiRequest(`/instructor/modules/${m.id}`, { auth: true, method: 'PATCH', body: { title: title.slice(0, 120) } }));
                    }}
                  >
                    Rename
                  </button>
                  <button
                    className={s.quiet}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Delete the section “${m.title}”? This cannot be undone.`)) run(() => apiRequest(`/instructor/modules/${m.id}`, { auth: true, method: 'DELETE' }));
                    }}
                  >
                    Delete section
                  </button>
                  {index > 0 && (
                    <button
                      className={s.quiet}
                      disabled={busy}
                      onClick={() =>
                        run(() => {
                          const ids = q.data!.modules.map(x => x.id);
                          [ids[index - 1], ids[index]] = [
                            ids[index],
                            ids[index - 1],
                          ];
                          return apiRequest(
                            `/instructor/courses/${courseId}/modules/order`,
                            {
                              auth: true,
                              method: 'PUT',
                              body: { moduleIds: ids },
                            },
                          );
                        })
                      }
                    >
                      Move up
                    </button>
                  )}
                </div>
              </div>
              <ul className={s.lessons}>
                {!m.lessons.length && <li className={s.emptySection}>This section is empty. Add its first lesson using the form below.</li>}
                {m.lessons.map((l, position) => (
                  <li key={l.id}>
                    <div className={s.lesson}>
                      <span>
                        <strong>{l.title}</strong>
                        <small>
                          {words(l.type)} ·{' '}
                          {l.isPublished ? 'Included in course' : 'Hidden from learners'}
                          {l.isPreview ? ' · Free preview enabled' : ''}
                        </small>
                        <small className={s.contentStatus}>{lessonContent(l)}</small>
                      </span>
                      <div className={s.actions}>
                        <button
                          className={s.quiet}
                          aria-expanded={open === l.id}
                          onClick={() => setOpen(open === l.id ? '' : l.id)}
                        >
                          {open === l.id ? 'Close' : 'Edit lesson'}
                        </button>
                        {position > 0 && (
                          <button
                            className={s.quiet}
                            disabled={busy}
                            aria-label={`Move ${l.title} up`}
                            onClick={() => run(() => {
                              const lessonIds = m.lessons.map(x => x.id);
                              [lessonIds[position - 1], lessonIds[position]] = [lessonIds[position], lessonIds[position - 1]];
                              return apiRequest(`/instructor/modules/${m.id}/lessons/order`, { auth: true, method: 'PUT', body: { lessonIds } });
                            })}
                          >
                            Move up
                          </button>
                        )}
                        <button
                          className={s.quiet}
                          disabled={busy}
                          aria-label={`Delete ${l.title}`}
                          onClick={() => {
                            if (window.confirm(`Delete the lesson “${l.title}” and everything in it? This cannot be undone.`)) run(() => apiRequest(`/instructor/lessons/${l.id}`, { auth: true, method: 'DELETE' }));
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {open === l.id && (
                      <div className={s.editor}>
                        <LessonEditor courseId={courseId} lesson={l} reload={q.reload} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <form
                className="support-form"
                style={{ padding: 18 }}
                onSubmit={e => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const form = e.currentTarget;
                  run(async () => {
                    const created = await apiRequest<LessonAuthoring>(`/instructor/modules/${m.id}/lessons`, {
                      auth: true,
                      method: 'POST',
                      body: {
                        type: f.get('type'),
                        title: String(f.get('title')).trim(),
                      },
                    });
                    form.reset();
                    setOpen(created.id);
                  });
                }}
              >
                <div className={s.two}>
                  <label>
                    Lesson title
                    <input name="title" required maxLength={160} placeholder="e.g. Welcome and what you will learn" />
                  </label>
                  <label>
                    Lesson type
                    <CustomSelect name="type">
                      {(
                        [
                          'video',
                          'document',
                          'quiz',
                          'assignment',
                        ] as LessonType[]
                      ).map(t => (
                        <option key={t} value={t}>{words(t)}</option>
                      ))}
                    </CustomSelect>
                  </label>
                </div>
                <p className={s.hint}>Choose Video for a recorded class, Document for reading material, Quiz for questions, or Assignment for work learners submit. The new lesson opens so you can add its content.</p>
                <button disabled={busy}>{busy ? 'Saving…' : 'Create lesson & add content'}</button>
              </form>
            </div>
          ))}
        </>
      )}
      <form
        className="support-form"
        onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          const title = String(new FormData(form).get('title')).trim();
          run(async () => {
            await apiRequest(`/instructor/courses/${courseId}/modules`, {
              auth: true,
              method: 'POST',
              body: { title },
            });
            form.reset();
          });
        }}
      >
        <label>
          New section title
          <input name="title" required maxLength={120} placeholder="e.g. Getting started" />
        </label>
        <p className={s.hint}>A section groups related lessons. Creating a section does not add learning content yet.</p>
        <button disabled={busy}>{busy ? 'Saving…' : 'Add section'}</button>
      </form>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
function lessonContent(lesson: LessonAuthoring): string {
  if (lesson.type === 'video') return videoState(lesson);
  if (lesson.type === 'document') return lesson.document ? 'Document attached' : 'Action needed: upload a lesson document';
  if (lesson.type === 'quiz') return lesson.quizId ? 'Open lesson to review quiz questions' : 'Quiz setup unavailable — reload and try again';
  return lesson.assessmentId ? 'Open lesson to review assignment instructions' : 'Assignment setup unavailable — reload and try again';
}
function videoState({video, pendingVideo, isPublished}: LessonAuthoring): string {
  if (!video) return 'Action needed: upload a lesson video';
  if (pendingVideo) return pendingVideo.processingStatus === 'failed'
    ? 'The new video could not be converted. Learners still see the old one; upload it again'
    : 'Converting the new video. Learners see the old one until it is ready';
  if (video.processingStatus === 'failed') return 'This video could not be converted. Upload it again';
  if (video.processingStatus !== 'ready') return 'Video uploaded, now converting';
  return isPublished ? 'Video ready' : 'Video ready. Tick “Include this lesson” below and save';
}
function LessonEditor({
  courseId,
  lesson,
  reload,
}: {
  courseId: string;
  lesson: LessonAuthoring;
  reload: () => void;
}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <>
      <div className={s.editorIntro}><h3>Edit “{lesson.title}”</h3><p>{lessonContent(lesson)}. Save lesson settings here; upload and quiz forms save separately below.</p></div>
      <form
        className="support-form"
        onSubmit={async e => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          setMessage('');
          try {
            const notes = String(f.get('notes')).split('\n').map(x => x.trim()).filter(Boolean);
            if (notes.length > 6 || notes.some(note => note.length > 200)) throw new Error('Use up to 6 board notes, with no more than 200 characters per note.');
            await apiRequest(`/instructor/lessons/${lesson.id}`, {
              auth: true,
              method: 'PATCH',
              body: {
                title: String(f.get('title')).trim(),
                isPreview: f.get('preview') === 'on',
                isPublished: f.get('published') === 'on',
                boardNotes: String(f.get('notes'))
                  .split('\n')
                  .map(x => x.trim())
                  .filter(Boolean),
              },
            });
            reload();
            setMessage('Lesson saved.');
          } catch (e) {
            setMessage(
              (e instanceof ApiProblem && e.fields.isPublished) || (e instanceof Error ? e.message : 'Could not save lesson.'),
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Lesson title
          <input
            name="title"
            required
            maxLength={160}
            defaultValue={lesson.title}
          />
        </label>
        <label className={s.checkRow}>
          <input
            name="preview"
            type="checkbox"
            defaultChecked={lesson.isPreview}
          />
          <span>
            <strong>Offer this lesson as a free preview</strong>
            <small className={s.fieldHelp}>
              Anyone browsing the course can watch this lesson without enrolling.
            </small>
          </span>
        </label>
        <label className={s.checkRow}>
          <input
            name="published"
            type="checkbox"
            defaultChecked={lesson.isPublished}
          />
          <span>
            <strong>Include this lesson when the course goes live</strong>
            <small className={s.fieldHelp}>
              Makes this lesson visible after approval. It does not publish the
              course or upload content.
            </small>
          </span>
        </label>
        <label>
          Board notes (optional) · one per line
          <textarea
            name="notes"
            defaultValue={lesson.boardNotes.join('\n')}
            maxLength={1205}
          />
        </label>
        <p className={s.hint}>Up to 6 notes, each at most 200 characters.</p>
        <button disabled={busy}>{busy ? 'Saving settings…' : 'Save lesson settings'}</button>
        {message && <p role="status">{message}</p>}
      </form>
      {(lesson.video || lesson.document) && <p className={s.attached}>Current file: {lesson.pendingVideo?.fileName ?? lesson.video?.fileName ?? lesson.document?.fileName}. Choosing another file replaces the lesson’s main content{lesson.video && 'pendingVideo' in lesson ? '; learners keep the old video until the new one is ready' : ''}.</p>}
      {['video', 'document'].includes(lesson.type) && (
        <UploadControl
          purpose={lesson.type === 'video' ? 'lesson_video' : 'lesson_document'}
          resourceId={lesson.id}
          onAttach={async id => {
            await apiRequest(
              `/instructor/lessons/${lesson.id}/${lesson.type}`,
              { auth: true, method: 'PUT', body: { uploadId: id } },
            );
            reload();
          }}
        />
      )}
      <details className={s.optionalResource}><summary>Optional: add a downloadable resource</summary><p className={s.hint}>Extra worksheets or reference files. These do not replace the main lesson video or document.</p>
      <UploadControl
        purpose="lesson_resource"
        resourceId={lesson.id}
        onAttach={async id => {
          await apiRequest(`/instructor/lessons/${lesson.id}/resources`, {
            auth: true,
            method: 'POST',
            body: { uploadId: id },
          });
          reload();
        }}
      />
      </details>
      {lesson.type === 'quiz' && !lesson.quizId && <p role="alert">The server has not provided a quiz editor for this lesson. Reload the curriculum; if it remains unavailable, contact support.</p>}
      {lesson.type === 'assignment' && !lesson.assessmentId && <p role="alert">The server has not provided an assignment editor for this lesson. Reload the curriculum; if it remains unavailable, contact support.</p>}
      {lesson.quizId && <QuizEditor id={lesson.quizId} />}{' '}
      {lesson.assessmentId && <AssignmentEditor id={lesson.assessmentId} />}
      <LessonAiKnowledgeCard
        courseId={courseId}
        lessonId={lesson.id}
        lessonTitle={lesson.title}
        boardNotes={lesson.boardNotes}
      />
    </>
  );
}
type UploadPhase = 'idle' | 'uploading' | 'attached' | 'error';
const sizeLabel = (n: number) =>
  n >= 1048576 ? `${(n / 1048576).toFixed(n >= 10485760 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
export function UploadControl({
  purpose,
  resourceId,
  onAttach,
}: {
  purpose: UploadPurpose;
  resourceId: string;
  onAttach: (id: string) => Promise<void>;
}) {
  const config = useApi<AppConfig>('/config', false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [over, setOver] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const previewUrl = useRef('');
  useEffect(() => () => { controller.current?.abort(); if (previewUrl.current) URL.revokeObjectURL(previewUrl.current); }, []);

  const isImage = purpose === 'course_thumbnail';
  const isVideo = purpose === 'lesson_video';
  const accept = purpose === 'csv_import' ? '.csv,text/csv' : isImage ? 'image/*' : isVideo ? 'video/*' : undefined;
  const limit = isVideo ? config.data?.limits?.videoBytes : isImage ? config.data?.limits?.imageBytes : undefined;
  const noun = isVideo ? 'video' : isImage ? 'image' : 'file';

  async function run(chosen: File) {
    if (limit && chosen.size > limit) {
      setPhase('error');
      setMessage(`This ${noun} is ${sizeLabel(chosen.size)}. The limit is ${sizeLabel(limit)}. Choose a smaller one.`);
      return;
    }
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    setPhase('uploading');
    setProgress(0);
    setMessage('');
    try {
      const up = await uploadFile(chosen, purpose, resourceId, c.signal, setProgress);
      if (up.processing?.status === 'failed') throw new Error(up.processing.error || 'Media processing failed.');
      if (!['uploaded', 'ready'].includes(up.status)) throw new Error('The file has not finished uploading.');
      await onAttach(up.id);
      setPhase('attached');
      setMessage('');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') {
        setPhase('idle');
        setMessage('Cancelled. Nothing was attached.');
      } else {
        setPhase('error');
        setMessage(e instanceof Error ? e.message : 'Upload failed. Please try again.');
      }
    }
  }

  function choose(next: File | undefined) {
    if (!next) return;
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = isImage || isVideo ? URL.createObjectURL(next) : '';
    setPreview(previewUrl.current);
    setFile(next);
    void run(next);
  }

  const busy = phase === 'uploading';
  // a long video takes a while to send; closing the tab would throw it away
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);
  const percent = Math.round(progress);
  return (
    <section className={s.upload}>
      <h3>
        {purpose === 'csv_import'
          ? 'Import cohort learners'
          : purpose === 'course_thumbnail'
          ? 'Course image'
          : purpose === 'lesson_video'
          ? 'Lesson video'
          : purpose === 'lesson_document'
          ? 'Lesson document'
          : 'Downloadable resource'}
      </h3>
      <p className={s.hint}>
        {purpose === 'lesson_video' ? 'Choose the video learners will watch (MP4 or MOV). Keep this page open until the upload finishes. It is then attached to this lesson and converted for smooth playback, which you do not need to wait for.' : purpose === 'lesson_document' ? 'Choose the reading material for this lesson. It will be attached after upload.' : purpose === 'lesson_resource' ? 'Choose an extra file learners can download alongside the lesson.' : 'Choose a file below. It will be attached when the upload is complete.'}
      </p>

      {file && (isImage || isVideo) && preview ? (
        <div className={s.preview}>
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Preview of the chosen image" />
          ) : (
            <video src={preview} controls muted playsInline preload="metadata" aria-label="Preview of the chosen video" />
          )}
        </div>
      ) : null}

      {file && (
        <p className={s.fileRow}>
          <strong>{file.name}</strong> <span>{sizeLabel(file.size)}</span>
        </p>
      )}

      {phase === 'uploading' && (
        <div className={s.uploadStatus} role="status" aria-live="polite">
          <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Upload progress">
            <span style={{ width: `${percent}%` }} />
          </div>
          <p>
            Uploading {file ? `${sizeLabel((percent / 100) * file.size)} of ${sizeLabel(file.size)}` : ''} · {percent}%
          </p>
          <button type="button" className={s.quiet} onClick={() => controller.current?.abort()}>
            Cancel upload
          </button>
        </div>
      )}

      {phase === 'attached' && (
        <p className={s.ok} role="status">
          ✓ Attached. {isVideo ? 'The video is now being converted. Its progress shows beside the lesson, and you can leave this page.' : isImage ? 'This image is now the course cover.' : 'This file is ready.'}
        </p>
      )}

      {phase === 'error' && (
        <div className={s.err} role="alert">
          <p>{message}</p>
          {file && (!limit || file.size <= limit) && (
            <button type="button" className={s.quiet} onClick={() => void run(file)}>
              Try again
            </button>
          )}
        </div>
      )}

      {!busy && (
        <label
          className={`${s.drop} ${over ? s.dropOver : ''}`}
          onDragOver={e => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files?.[0]); }}
        >
          <input
            type="file"
            aria-label={`Choose ${purpose.replaceAll('_', ' ')}`}
            accept={accept}
            onChange={e => { choose(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }}
          />
          <span className={s.dropBadge} aria-hidden="true">
            <WorkspaceIcon kind={isImage ? 'award' : isVideo ? 'book' : 'edit'} />
          </span>
          <strong>{phase === 'attached' ? `Replace this ${noun}` : file ? `Choose a different ${noun}` : `Drag and drop your ${noun} to upload`}</strong>
          {limit ? <small>Up to {sizeLabel(limit)}</small> : null}
          <span className={s.dropBtn}>Upload {noun}</span>
        </label>
      )}

      {phase === 'idle' && message && <p role="status">{message}</p>}
    </section>
  );
}
function PricingPanel({ courseId }: { courseId: string }) {
  const q = useApi<Pricing>(`/instructor/courses/${courseId}/pricing`);
  return (
    <section>
      <h2>Pricing and promotions</h2>
      {!q.data ? (
        <ApiState {...q} shape="form" />
      ) : (
        <PricingForm
          key={JSON.stringify(q.data)}
          pricing={q.data}
          courseId={courseId}
          reload={q.reload}
        />
      )}
    </section>
  );
}
function PricingForm({
  pricing,
  courseId,
  reload,
}: {
  pricing: Pricing;
  courseId: string;
  reload: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const config = useApi<AppConfig>('/config', false);
  return (
    <form
      className="support-form"
      onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const currency = String(f.get('currency')).trim().toUpperCase();
        const amountMinor = Math.round(Number(f.get('price')) * 100);
        const listed = String(f.get('listPrice'));
        const enabled = f.get('discount') === 'on';
        setBusy(true);
        setMessage('');
        setIsError(false);
        try {
          if (!Number.isSafeInteger(amountMinor) || amountMinor < 0)
            throw new Error('Enter a valid price.');
          await apiRequest(`/instructor/courses/${courseId}/pricing`, {
            auth: true,
            method: 'PUT',
            body: {
              price: { amountMinor, currency },
              listPrice: listed
                ? { amountMinor: Math.round(Number(listed) * 100), currency }
                : null,
              discount: enabled
                ? {
                    enabled: true,
                    promoCode: String(f.get('promo')).trim().toUpperCase(),
                    percent: Number(f.get('percent')),
                    ...(pricing.discount?.validUntil
                      ? { validUntil: pricing.discount.validUntil }
                      : {}),
                    ...(pricing.discount?.maxUses
                      ? { maxUses: pricing.discount.maxUses }
                      : {}),
                  }
                : { enabled: false },
            },
          });
          reload();
          setMessage('Pricing saved.');
        } catch (e) {
          setIsError(true);
          setMessage(formatStudioError(e, 'Could not save pricing.'));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className={s.two}>
        <label>
          Price · 0 for a free course
          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={(pricing.price?.amountMinor ?? 0) / 100}
          />
        </label>
        <label>
          Currency
          <CustomSelect
            name="currency"
            required
            defaultValue={pricing.price?.currency ?? config.data?.currency ?? 'NGN'}
          >
            {Array.from(
              new Set([
                ...(config.data?.currencies ?? []),
                config.data?.currency ?? 'NGN',
                ...(pricing.price?.currency ? [pricing.price.currency] : []),
              ]),
            ).map(code => (
              <option key={code} value={code}>
                {code === 'NGN' ? 'NGN (₦) — Nigerian Naira' : code}
              </option>
            ))}
          </CustomSelect>
        </label>
      </div>
      <label>
        Original price · optional
        <input
          name="listPrice"
          type="number"
          min="0"
          step="0.01"
          defaultValue={
            pricing.listPrice ? pricing.listPrice.amountMinor / 100 : ''
          }
        />
      </label>
      <label className={s.checkRow}>
        <input
          name="discount"
          type="checkbox"
          defaultChecked={pricing.discount?.enabled}
        />
        <span>
          <strong>Enable promo code</strong>
          <small className={s.fieldHelp}>
            Let learners apply a discount code during checkout.
          </small>
        </span>
      </label>
      <div className={s.two}>
        <label>
          Promo code
          <input
            name="promo"
            pattern="[A-Za-z0-9]{3,24}"
            defaultValue={pricing.discount?.promoCode ?? ''}
          />
        </label>
        <label>
          Discount percent
          <input
            name="percent"
            type="number"
            min="1"
            max="100"
            defaultValue={pricing.discount?.percent ?? ''}
          />
        </label>
      </div>
      <button disabled={busy}>{busy ? 'Saving…' : 'Save pricing'}</button>
      {message && (
        <div className={isError ? s.err : s.ok} role={isError ? 'alert' : 'status'}>
          {message}
        </div>
      )}
    </form>
  );
}
const checkHelp: Record<PublishChecklist['items'][number]['key'], {done: string; todo: string}> = {
  curriculum_has_lessons: {done: 'The server accepted your curriculum. Review the lesson content before submitting.', todo: 'Add a lesson, attach its video or document (or configure its quiz/assignment), and save its settings. A lesson title and the “Include” switch alone do not confirm that its content is ready. If content is attached but this check still fails after refreshing, the backend must explain or correct the readiness result.'},
  quizzes_added: {done: 'The server accepted the quiz requirement.', todo: 'Choose Quiz when adding a lesson, open its editor, add questions and correct answers, then save the quiz.'},
  pricing_set: {done: 'Course pricing has been saved.', todo: 'Choose a currency and save your price. Enter 0 for a free course; a free course still needs its pricing saved.'},
  catalog_details_complete: {done: 'The server accepted your course details.', todo: 'Save your course title, description, category and learning outcomes in Course details, then refresh these checks.'},
  thumbnail_added: {done: 'A cover image is attached to your course.', todo: 'Upload a cover image and wait until it is attached. Selecting a file alone does not complete this step.'},
};
function Publishing({
  course,
  reload,
  go,
}: {
  course: InstructorCourse;
  reload: () => void;
  go: (tab: Tab) => void;
}) {
  const q = useApi<PublishChecklist>(
    `/instructor/courses/${course.id}/publish-checklist`,
  );
  const curriculum = useApi<CurriculumAuthoring>(`/instructor/courses/${course.id}/curriculum`);
  const lessons = curriculum.data?.modules.flatMap(section => section.lessons);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [level, setLevel] = useState<string>(course.level ?? 'beginner');
  const isPublished = course.status === 'published';
  return (
    <section>
      <h2>{isPublished ? 'Course status: Published' : 'Ready for review?'}</h2>
      {isPublished && (
        <div className={s.attached} role="status">
          <strong>This course is live to learners.</strong>
          <p>
            You can edit course details, lessons, videos, cover image, and pricing on the earlier steps at any time — your saved changes update the live course directly without going back to review.
          </p>
        </div>
      )}
      <button className={s.quiet} disabled={q.loading||busy} onClick={() => {q.reload(); curriculum.reload();}}>Refresh readiness checks</button>
      {!isPublished && (
        <p>Review each requirement below. “Complete” means the server has accepted that requirement; “Needs attention” means you must make a change. Submitting sends your course for approval, and does not make it public immediately.</p>
      )}
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <div className={s.readiness}><strong>{q.data.ready} of {q.data.total} requirements complete</strong><progress max={Math.max(q.data.total, 1)} value={q.data.ready} aria-label="Course readiness" /><p>{q.data.canPublish ? 'Your course is ready to submit for review.' : 'Complete the items marked Needs attention, then refresh these checks.'}</p></div>
          {lessons && <p className={s.hint}>Saved curriculum: {curriculum.data!.modules.length} sections · {lessons.length} lessons · {lessons.filter(lesson => lesson.isPublished).length} marked for inclusion.</p>}
          {lessons && lessons.length > 0 && q.data.items.some(item => item.key === 'curriculum_has_lessons' && !item.ok) && <div className={s.attached} role="status"><strong>Your lessons are saved, but the server has not accepted the curriculum check.</strong><p>Review the content status beside each lesson, save any missing content, and refresh these checks. If every lesson is configured and this still fails, support needs to inspect the backend readiness result. You do not need to create the same lessons again.</p></div>}
          <ul className={s.checks}>
            {q.data.items.map(item => (
              <li key={item.key}>
                <div className={s.checkDetail}><span><WorkspaceIcon kind={item.ok ? 'check' : 'alert'} /><strong>{item.label}</strong></span><b className={item.ok ? s.complete : s.needsAttention}>{item.ok ? 'Complete' : 'Needs attention'}</b><p>{checkHelp[item.key]?.[item.ok ? 'done' : 'todo'] ?? 'Review this requirement and refresh the checks after saving.'}</p></div>
                {!item.ok && item.fixTarget && (
                  <button
                    className={s.quiet}
                    onClick={() => go(item.fixTarget as Tab)}
                  >
                    {item.fixTarget === 'curriculum' ? 'Review lessons' : item.fixTarget === 'basics' ? 'Edit course details' : item.fixTarget === 'pricing' ? 'Set course price' : 'Add cover image'}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {isPublished ? (
            <Link className={ws.btnLink} href="/instructor/courses">
              <GoBack />Back to my courses
            </Link>
          ) : (
            <button
              className="primary"
              disabled={
                busy ||
                !q.data.canPublish ||
                course.status === 'in_review'
              }
              onClick={async () => {
                setBusy(true);
                setMessage('');
                try {
                  await apiRequest(`/instructor/courses/${course.id}/publish`, {
                    auth: true,
                    method: 'POST',
                  });
                  reload();
                  q.reload();
                  setMessage('Course submitted for publication review.');
                } catch (e) {
                  setMessage(
                    e instanceof Error ? e.message : 'Could not submit course.',
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {course.status === 'in_review' ? 'Submitted for review' : 'Submit for review'}
            </button>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
