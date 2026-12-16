'use client';
import {CustomSelect} from './CustomSelect';
import {CustomDateTimeSelect} from './DateTimeSelect';
import { useState } from 'react';
import { apiRequest } from '@/lib/session';
import { useApi } from '@/lib/use-api';
import type {
  QuizBuilder,
  QuestionInput,
  AssessmentBuilder,
} from '@/lib/api-contract';
import { ApiState } from './AccountFrame';
import s from './InstructorStudio.module.css';
const value = (f: FormData, key: string) => String(f.get(key) ?? '').trim();
function localDate(value: string | null) {
  if (!value) return '';
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function QuizEditor({ id }: { id: string }) {
  const q = useApi<QuizBuilder>(`/instructor/quizzes/${id}`);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(job: () => Promise<unknown>) {
    setBusy(true);
    setMessage('');
    try {
      await job();
      q.reload();
      setMessage('Quiz saved.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save quiz.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h3>Quiz builder</h3>
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <>
          <form
            key={q.data.updatedAt}
            className="support-form"
            onSubmit={e => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(() =>
                apiRequest(`/instructor/quizzes/${id}`, {
                  auth: true,
                  method: 'PUT',
                  body: {
                    title: value(f, 'title'),
                    passMarkPct: Number(f.get('pass')),
                    timeLimitMinutes: value(f, 'time')
                      ? Number(f.get('time'))
                      : null,
                    maxAttempts: value(f, 'attempts')
                      ? Number(f.get('attempts'))
                      : null,
                    shuffleQuestions: f.get('shuffle') === 'on',
                  },
                }),
              );
            }}
          >
            <label>
              Quiz title
              <input
                name="title"
                required
                maxLength={160}
                defaultValue={q.data.title}
              />
            </label>
            <div className={s.two}>
              <label>
                Pass mark (%)
                <input
                  name="pass"
                  type="number"
                  min="0"
                  max="100"
                  required
                  defaultValue={q.data.passMarkPct}
                />
              </label>
              <label>
                Time limit · minutes, blank for none
                <input
                  name="time"
                  type="number"
                  min="1"
                  max="300"
                  defaultValue={q.data.timeLimitMinutes ?? ''}
                />
              </label>
            </div>
            <label>
              Maximum attempts · blank for unlimited
              <input
                name="attempts"
                type="number"
                min="1"
                max="20"
                defaultValue={q.data.maxAttempts ?? ''}
              />
            </label>
            <label>
              <input
                name="shuffle"
                type="checkbox"
                defaultChecked={q.data.shuffleQuestions}
              />{' '}
              Shuffle questions
            </label>
            <button disabled={busy}>Save quiz settings</button>
          </form>
          <h4>{q.data.questionCount} questions</h4>
          {q.data.questions.map((question, index) => (
            <details key={question.id} className={s.module}>
              <summary className={s.moduleHead}>
                {index + 1}. {question.prompt}
              </summary>
              <div className={s.editor}>
                <QuestionForm
                  quizId={id}
                  id={question.id}
                  initial={question as unknown as QuestionInput}
                  saved={q.reload}
                />
                <div className="row-actions">
                  {index > 0 && (
                    <button type="button" className={s.quiet} disabled={busy} onClick={() => run(() => {
                      const questionIds = q.data!.questions.map(x => x.id);
                      [questionIds[index - 1], questionIds[index]] = [questionIds[index], questionIds[index - 1]];
                      return apiRequest(`/instructor/quizzes/${id}/questions/order`, { auth: true, method: 'PUT', body: { questionIds } });
                    })}>Move up</button>
                  )}
                  <button type="button" className={s.quiet} disabled={busy} onClick={() => {
                    if (window.confirm('Delete this question?')) run(() => apiRequest(`/instructor/quizzes/${id}/questions/${question.id}`, { auth: true, method: 'DELETE' }));
                  }}>Delete question</button>
                </div>
              </div>
            </details>
          ))}
          <details className={s.module}>
            <summary className={s.moduleHead}>Add a question</summary>
            <div className={s.editor}>
              <QuestionForm quizId={id} saved={q.reload} />
            </div>
          </details>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
function QuestionForm({
  quizId,
  id,
  initial,
  saved,
}: {
  quizId: string;
  id?: string;
  initial?: QuestionInput;
  saved: () => void;
}) {
  const [type, setType] = useState<QuestionInput['type']>(
    initial?.type ?? 'multiple_choice',
  );
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="support-form"
      onSubmit={async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const body: QuestionInput = {
          type,
          prompt: value(f, 'prompt'),
          points: Number(f.get('points')),
          explanation: value(f, 'explanation') || null,
          topic: value(f, 'topic') || null,
        };
        if (type === 'multiple_choice') {
          const opts = value(f, 'options')
            .split('\n')
            .map(t => t.trim())
            .filter(Boolean);
          const correct = Number(f.get('correct'));
          if (
            opts.length < 2 ||
            opts.length > 8 ||
            correct < 1 ||
            correct > opts.length
          ) {
            setMessage(
              'Add 2–8 choices and select a valid correct choice number.',
            );
            return;
          }
          body.options = opts.map((text, i) => ({
            text,
            isCorrect: i === correct - 1,
          }));
        } else if (type === 'true_false')
          body.correctBoolean = f.get('boolean') === 'true';
        else
          body.acceptedAnswers = value(f, 'answers')
            .split('\n')
            .map(t => t.trim())
            .filter(Boolean);
        setBusy(true);
        setMessage('');
        try {
          await apiRequest(
            `/instructor/quizzes/${quizId}/questions${id ? '/' + id : ''}`,
            { auth: true, method: id ? 'PUT' : 'POST', body },
          );
          saved();
          setMessage('Question saved.');
        } catch (e) {
          setMessage(
            e instanceof Error ? e.message : 'Could not save question.',
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Question type
        <CustomSelect
          value={type}
          onValueChange={value => setType(value as QuestionInput['type'])}
        >
          <option value="multiple_choice">Multiple choice</option>
          <option value="true_false">True or false</option>
          <option value="short_answer">Short answer</option>
        </CustomSelect>
      </label>
      <label>
        Question
        <textarea
          name="prompt"
          required
          maxLength={1000}
          defaultValue={initial?.prompt}
        />
      </label>
      <div className={s.two}>
        <label>
          Points
          <input
            name="points"
            type="number"
            min="1"
            max="100"
            required
            defaultValue={initial?.points ?? 1}
          />
        </label>
        <label>
          Topic · optional
          <input
            name="topic"
            maxLength={80}
            defaultValue={initial?.topic ?? ''}
          />
        </label>
      </div>
      {type === 'multiple_choice' ? (
        <>
          <label>
            Answer choices · one per line
            <textarea
              name="options"
              required
              rows={5}
              defaultValue={initial?.options?.map(x => x.text).join('\n') ?? ''}
            />
          </label>
          <label>
            Correct choice number
            <input
              name="correct"
              type="number"
              min="1"
              max="8"
              required
              defaultValue={
                initial?.options
                  ? initial.options.findIndex(x => x.isCorrect) + 1
                  : ''
              }
            />
          </label>
        </>
      ) : type === 'true_false' ? (
        <label>
          Correct answer
          <CustomSelect
            name="boolean"
            defaultValue={initial?.correctBoolean === false ? 'false' : 'true'}
          >
            <option value="true">True</option>
            <option value="false">False</option>
          </CustomSelect>
        </label>
      ) : (
        <label>
          Accepted answers · one per line, leave blank for instructor grading
          <textarea
            name="answers"
            defaultValue={initial?.acceptedAnswers?.join('\n') ?? ''}
          />
        </label>
      )}
      <label>
        Explanation · optional
        <textarea
          name="explanation"
          maxLength={1000}
          defaultValue={initial?.explanation ?? ''}
        />
      </label>
      <button disabled={busy}>
        {busy ? 'Saving…' : id ? 'Save question' : 'Add question'}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
export function AssignmentEditor({ id }: { id: string }) {
  const q = useApi<AssessmentBuilder>(`/instructor/assessments/${id}`);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <section>
      <h3>Assignment builder</h3>
      {!q.data ? (
        <ApiState {...q} />
      ) : (
        <form
          key={q.data.updatedAt}
          className="support-form"
          onSubmit={async e => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setMessage('');
            try {
              await apiRequest(`/instructor/assessments/${id}`, {
                auth: true,
                method: 'PUT',
                body: {
                  title: value(f, 'title'),
                  brief: value(f, 'brief') || null,
                  dueAt: value(f, 'due')
                    ? new Date(value(f, 'due')).toISOString()
                    : null,
                  plagiarismCheck: f.get('plagiarism') === 'on',
                  maxAttempts: value(f, 'attempts')
                    ? Number(f.get('attempts'))
                    : null,
                  maxScore: Number(f.get('score')),
                },
              });
              q.reload();
              setMessage('Assignment saved.');
            } catch (e) {
              setMessage(
                e instanceof Error ? e.message : 'Could not save assignment.',
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Assignment title
            <input
              name="title"
              required
              maxLength={160}
              defaultValue={q.data.title}
            />
          </label>
          <label>
            Assignment instructions
            <textarea
              name="brief"
              maxLength={5000}
              rows={7}
              defaultValue={q.data.brief ?? ''}
            />
          </label>
          <label>
            Due date and time · your local timezone
            <CustomDateTimeSelect
              name="due"
              defaultValue={localDate(q.data.dueAt)}
              aria-label="Assignment due date and time"
            />
          </label>
          <div className={s.two}>
            <label>
              Maximum score
              <input
                name="score"
                type="number"
                min="1"
                max="1000"
                required
                defaultValue={q.data.maxScore}
              />
            </label>
            <label>
              Maximum attempts · blank for unlimited
              <input
                name="attempts"
                type="number"
                min="1"
                max="10"
                defaultValue={q.data.maxAttempts ?? ''}
              />
            </label>
          </div>
          <label>
            <input
              name="plagiarism"
              type="checkbox"
              defaultChecked={q.data.plagiarismCheck}
            />{' '}
            Request plagiarism checking
          </label>
          <p className={s.hint}>
            Plagiarism checks require the configured detection service. A saved
            setting does not mean the service has analyzed a submission.
          </p>
          <button disabled={busy}>Save assignment</button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
