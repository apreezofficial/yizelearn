// Yizelearn AI Service client (OpenAPI: https://13-61-198-227.sslip.io/docs).
export const AI_SERVICE_URL = 'https://13-61-198-227.sslip.io';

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

export type AiChatResponse = {
  reply: string;
  citations: AiCitation[];
  draft_action: AiDraftAction | null;
  needs_approval: boolean;
  handoff: boolean;
  handoff_reason: string | null;
  skipped_reason: string | null;
};

export type AiPracticeItem = {
  item_type: 'mcq' | 'short_answer' | 'flashcard';
  question: string;
  options: string[] | null;
  answer: string;
  explanation: string;
  source_lesson: string | null;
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

export type AiStudyPlanResponse = {
  user_id: string;
  course_id: string;
  goal: string;
  deadline: string;
  weekly_schedule: AiStudySession[];
  needs_approval: boolean;
};

export type AiCourseBuilderLesson = {
  title: string;
  summary: string;
  learning_goals: string[];
  slide_points: string[];
};

export type AiCourseBuilderModule = {
  module_number: number;
  title: string;
  lessons: AiCourseBuilderLesson[];
};

export type AiCourseBuilderResponse = {
  course_id: string;
  modules: AiCourseBuilderModule[];
  needs_approval: boolean;
};

export type AiIngestResponse = {
  status: 'ingested';
  course_id: string;
  doc_id: string;
  chunks_created: number;
};

async function aiFetch<T>(
  path: string,
  options: {method?: 'GET' | 'POST' | 'DELETE'; body?: unknown; timeoutMs?: number} = {},
): Promise<T> {
  const {method = 'GET', body, timeoutMs = 45000} = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {Accept: 'application/json'};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${AI_SERVICE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const raw = await res.text();
    let parsed: unknown;
    try {
      parsed = raw ? JSON.parse(raw) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!res.ok) {
      const detail =
        parsed && typeof parsed === 'object' && 'detail' in parsed
          ? String((parsed as {detail?: unknown}).detail)
          : `AI request failed (${res.status})`;
      throw new Error(detail);
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('The AI service took too long to respond. Please try again.');
    }
    throw err instanceof Error ? err : new Error('Could not reach the AI service.');
  } finally {
    clearTimeout(timer);
  }
}

export const aiApi = {
  health: () => aiFetch<Record<string, string>>('/health'),

  chat: (payload: {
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
  }) => aiFetch<AiChatResponse>('/chat', {method: 'POST', body: payload}),

  practice: (payload: {
    course_id: string;
    topic: string;
    weak_areas?: string[];
    question_count?: number;
  }) => aiFetch<AiPracticeResponse>('/practice', {method: 'POST', body: payload}),

  studyPlan: (payload: {
    user_id: string;
    course_id: string;
    goal: string;
    deadline: string;
    free_hours_per_week: number;
    missed_sessions?: string[];
    changing_goal_or_deadline?: boolean;
  }) => aiFetch<AiStudyPlanResponse>('/study-plan', {method: 'POST', body: payload}),

  courseBuilder: (payload: {
    course_id: string;
    raw_text: string;
    target_audience?: string | null;
  }) => aiFetch<AiCourseBuilderResponse>('/course-builder', {method: 'POST', body: payload}),

  ingest: (payload: {
    course_id: string;
    doc_id: string;
    lesson_title: string;
    text: string;
    metadata?: Record<string, unknown>;
  }) => aiFetch<AiIngestResponse>('/ingest', {method: 'POST', body: payload}),

  removeIngest: (courseId: string, docId: string) =>
    aiFetch<{status: 'deleted' | 'not_found'; course_id: string; doc_id: string}>(
      `/ingest/${encodeURIComponent(courseId)}/${encodeURIComponent(docId)}`,
      {method: 'DELETE'},
    ),
};
