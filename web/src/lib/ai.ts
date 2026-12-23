import { ApiProblem, apiRequest } from './session';

export type AiChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type AiCitation = {
  lessonId: string;
  lessonTitle: string;
  snippet: string;
};

export type AiChatResponse = {
  reply: string | null;
  citations: AiCitation[];
  needsApproval: boolean;
  handoff: boolean;
  handoffReason: string | null;
  skippedReason: string | null;
};

export type AiPracticeItem = {
  itemType: 'mcq' | 'short_answer' | 'flashcard';
  question: string;
  options: string[] | null;
  answer: string;
  explanation: string;
  sourceLesson: string | null;
};

export type AiPracticeResponse = {
  topic: string;
  graded: false;
  items: AiPracticeItem[];
};

export type AiStudySession = {
  day: string;
  durationMinutes: number;
  focusTopic: string;
  taskSummary: string;
};

export type AiStudyPlanResponse = {
  goal: string;
  deadline: string;
  weeklySchedule: AiStudySession[];
  needsApproval: boolean;
};

export type AiDraftLesson = {
  title: string;
  summary: string;
  learningGoals: string[];
  slidePoints: string[];
};

export type AiDraftModule = {
  moduleNumber: number;
  title: string;
  lessons: AiDraftLesson[];
};

export type AiCourseBuilderResponse = {
  needsApproval: true;
  modules: AiDraftModule[];
};

export type AiKnowledgeResponse = {
  ingested: number;
  removed: number;
  chunks: number;
};

const AI_TIMEOUT_MS = 90000;

/** What to tell the learner when the tutor sends no answer. */
export function aiNoReplyText(res: {skippedReason?: string | null; handoff?: boolean}): string {
  if (res.skippedReason === 'ai_disabled') return 'The AI tutor is switched off for this course. Ask your instructor, or try the Help guides.';
  if (res.skippedReason === 'human_taken_over') return 'Your instructor has taken over this conversation, so they will reply to you directly.';
  if (res.handoff) return 'This one is best answered by a person. Please ask your instructor.';
  return 'I could not answer that just now. Try rephrasing it, or ask your instructor.';
}


export function isAiAccessHidden(err: unknown): boolean {
  return (
    err instanceof ApiProblem &&
    err.status === 403 &&
    (err.code === 'not_enrolled' || err.code === 'forbidden' || !err.code)
  );
}

export function formatAiError(err: unknown, fallback = 'The AI assistant is not available right now.'): string {
  if (err instanceof ApiProblem) {
    if (err.status === 401) return 'Please sign in to use the AI assistant.';
    if (err.status === 403) return 'AI assistance is available only to enrolled learners or the course instructor.';
    if (err.status === 404) return 'We could not find that course or lesson.';
    if (err.status === 409 && err.code === 'invalid_state') {
      return 'Practice questions are paused while a quiz or assignment is open.';
    }
    if (err.status === 422 && err.code === 'validation_failed') {
      return err.message || 'Please check your input and try again.';
    }
    if (err.status === 429) return 'Slow down a little — please wait a moment and try again.';
    if (err.status === 502 || err.code === 'provider_unavailable') {
      return 'The AI assistant is not available right now.';
    }
    if (err.status === 0) return 'We could not reach yizelearn. Check your connection and try again.';
    return fallback;
  }
  if (err instanceof DOMException && err.name === 'AbortError') {
    return 'The AI assistant took too long to reply. Please try again.';
  }
  return fallback;
}

export async function aiChat(
  courseId: string,
  payload: { message: string; history?: AiChatMessage[] },
): Promise<AiChatResponse> {
  const trimmedMessage = payload.message.trim().slice(0, 4000);
  const recentHistory = payload.history
    ?.slice(-10)
    .map(m => ({ role: m.role, content: m.content.slice(0, 8000) }));
  return apiRequest<AiChatResponse>(`/courses/${encodeURIComponent(courseId)}/ai/chat`, {
    auth: true,
    method: 'POST',
    timeoutMs: AI_TIMEOUT_MS,
    body: {
      message: trimmedMessage,
      ...(recentHistory?.length ? { history: recentHistory } : {}),
    },
  });
}

export async function aiPractice(
  courseId: string,
  payload: { topic: string; weakAreas?: string[]; questionCount?: number },
): Promise<AiPracticeResponse> {
  const weakAreas = payload.weakAreas
    ?.map(w => w.trim())
    .filter(Boolean)
    .slice(0, 10);
  const questionCount =
    payload.questionCount !== undefined
      ? Math.max(1, Math.min(20, Math.round(payload.questionCount)))
      : undefined;
  return apiRequest<AiPracticeResponse>(`/courses/${encodeURIComponent(courseId)}/ai/practice`, {
    auth: true,
    method: 'POST',
    timeoutMs: AI_TIMEOUT_MS,
    body: {
      topic: payload.topic.trim().slice(0, 200),
      ...(weakAreas?.length ? { weakAreas } : {}),
      ...(questionCount !== undefined ? { questionCount } : {}),
    },
  });
}

export async function aiStudyPlan(
  courseId: string,
  payload: {
    goal: string;
    deadline: string;
    freeHoursPerWeek: number;
    missedSessions?: string[];
    changingGoalOrDeadline?: boolean;
  },
): Promise<AiStudyPlanResponse> {
  return apiRequest<AiStudyPlanResponse>(`/courses/${encodeURIComponent(courseId)}/ai/study-plan`, {
    auth: true,
    method: 'POST',
    timeoutMs: AI_TIMEOUT_MS,
    body: {
      goal: payload.goal.trim().slice(0, 500),
      deadline: payload.deadline.trim(),
      freeHoursPerWeek: Math.max(0.5, Math.min(168, payload.freeHoursPerWeek)),
      ...(payload.missedSessions?.length ? { missedSessions: payload.missedSessions } : {}),
      ...(payload.changingGoalOrDeadline !== undefined
        ? { changingGoalOrDeadline: payload.changingGoalOrDeadline }
        : {}),
    },
  });
}

export async function aiCourseBuilder(
  courseId: string,
  payload: { rawText: string; targetAudience?: string },
): Promise<AiCourseBuilderResponse> {
  const audience = payload.targetAudience?.trim().slice(0, 300);
  return apiRequest<AiCourseBuilderResponse>(
    `/courses/${encodeURIComponent(courseId)}/ai/course-builder`,
    {
      auth: true,
      method: 'POST',
      timeoutMs: AI_TIMEOUT_MS,
      body: {
        rawText: payload.rawText.trim().slice(0, 60000),
        ...(audience ? { targetAudience: audience } : {}),
      },
    },
  );
}

export async function aiIndexCourseKnowledge(courseId: string): Promise<AiKnowledgeResponse> {
  return apiRequest<AiKnowledgeResponse>(
    `/courses/${encodeURIComponent(courseId)}/ai/knowledge`,
    {
      auth: true,
      method: 'POST',
      timeoutMs: AI_TIMEOUT_MS,
    },
  );
}
