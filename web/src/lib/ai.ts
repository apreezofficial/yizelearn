export type AiRole = 'learner' | 'instructor';

export type AiChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type AiCitation = {
  doc_id: string;
  lesson_title: string;
  snippet: string;
};

export type AiDraftAction = {
  action_type: 'generate_practice' | 'propose_study_plan' | 'escalate_to_human';
  payload: Record<string, unknown>;
};

export type AiChatRequest = {
  user_id: string;
  role: AiRole;
  course_id: string;
  message: string;
  history?: AiChatMessage[];
  instructor_style?: string | null;
  state_flags?: {
    ai_enabled?: boolean;
    human_taken_over?: boolean;
    is_graded_context?: boolean;
  };
};

export type AiChatResponse = {
  reply: string | null;
  citations: AiCitation[];
  draft_action: AiDraftAction | null;
  needs_approval: boolean;
  handoff: boolean;
  handoff_reason: string | null;
  skipped_reason: 'ai_disabled' | 'human_taken_over' | null;
};

export type AiPracticeItem = {
  item_type: 'mcq' | 'short_answer' | 'flashcard';
  question: string;
  options?: string[] | null;
  answer: string;
  explanation: string;
  source_lesson?: string | null;
};

export type AiPracticeRequest = {
  course_id: string;
  topic: string;
  weak_areas?: string[];
  question_count?: number;
};

export type AiPracticeResponse = {
  course_id: string;
  topic: string;
  items: AiPracticeItem[];
  graded: false;
};

export type AiStudySession = {
  day: string;
  duration_minutes: number;
  focus_topic: string;
  task_summary: string;
};

export type AiStudyPlanRequest = {
  user_id: string;
  course_id: string;
  goal: string;
  deadline: string;
  free_hours_per_week: number;
  missed_sessions?: string[];
  changing_goal_or_deadline?: boolean;
};

export type AiStudyPlanResponse = {
  user_id: string;
  course_id: string;
  goal: string;
  deadline: string;
  weekly_schedule: AiStudySession[];
  needs_approval: boolean;
};

export type AiDraftLesson = {
  title: string;
  summary: string;
  learning_goals: string[];
  slide_points: string[];
};

export type AiDraftModule = {
  module_number: number;
  title: string;
  lessons: AiDraftLesson[];
};

export type AiCourseBuilderRequest = {
  course_id: string;
  raw_text: string;
  target_audience?: string | null;
};

export type AiCourseBuilderResponse = {
  course_id: string;
  modules: AiDraftModule[];
  needs_approval: true;
};

export type AiIngestRequest = {
  course_id: string;
  doc_id: string;
  lesson_title: string;
  text: string;
  metadata?: Record<string, unknown>;
};

export type AiIngestResponse = {
  status: 'ingested';
  course_id: string;
  doc_id: string;
  chunks_created: number;
};

async function aiCall<T>(path: string, method: 'GET' | 'POST' | 'DELETE', body?: unknown): Promise<T> {
  const res = await fetch(`/api/ai/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      data && typeof data === 'object' && 'detail' in data
        ? typeof (data as { detail?: unknown }).detail === 'string'
          ? (data as { detail: string }).detail
          : 'Check your inputs and try again.'
        : 'AI request failed.';
    throw new Error(msg);
  }
  return data as T;
}

export const webAiApi = {
  chat: (body: AiChatRequest) => aiCall<AiChatResponse>('chat', 'POST', body),
  practice: (body: AiPracticeRequest) => aiCall<AiPracticeResponse>('practice', 'POST', body),
  studyPlan: (body: AiStudyPlanRequest) => aiCall<AiStudyPlanResponse>('study-plan', 'POST', body),
  courseBuilder: (body: AiCourseBuilderRequest) => aiCall<AiCourseBuilderResponse>('course-builder', 'POST', body),
  ingest: (body: AiIngestRequest) => aiCall<AiIngestResponse>('ingest', 'POST', body),
  removeIngest: (courseId: string, docId: string) =>
    aiCall<{ status: 'deleted' | 'not_found'; course_id: string; doc_id: string }>(
      `ingest/${encodeURIComponent(courseId)}/${encodeURIComponent(docId)}`,
      'DELETE',
    ),
};
