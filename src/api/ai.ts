import {ApiError, request} from './client';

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
    err instanceof ApiError &&
    err.status === 403 &&
    (err.code === 'not_enrolled' || err.code === 'forbidden' || !err.code)
  );
}

export function formatAiError(
  err: unknown,
  fallback = 'The AI assistant is not available right now.',
): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return 'Please sign in to use the AI assistant.';
    if (err.status === 403) return 'AI assistance is available only to enrolled learners or the course instructor.';
    if (err.status === 404) return 'We could not find that course or lesson.';
    if (err.status === 409 && err.code === 'invalid_state') {
      return 'Practice questions are paused while a quiz or assignment is open.';
    }
    if (err.status === 422 && err.code === 'validation_failed') {
      const firstField = err.details ? Object.values(err.details).flat()[0] : undefined;
      return firstField || err.message || 'Please check your details and try again.';
    }
    if (err.status === 429) return 'Slow down a little — please wait a moment and try again.';
    if (err.status === 502 || err.code === 'provider_unavailable') {
      return 'The AI assistant is not available right now.';
    }
    if (err.status === 0) return 'Can\'t reach yizelearn right now. Check your connection and try again.';
    return fallback;
  }
  return fallback;
}

export const aiApi = {
  chat: (courseId: string, payload: {message: string; history?: AiChatMessage[]}) => {
    const history = payload.history
      ?.slice(-10)
      .map(m => ({role: m.role, content: m.content.slice(0, 8000)}));
    return request<AiChatResponse>(`/courses/${encodeURIComponent(courseId)}/ai/chat`, {
      method: 'POST',
      timeoutMs: AI_TIMEOUT_MS,
      body: {
        message: payload.message.trim().slice(0, 4000),
        ...(history?.length ? {history} : {}),
      },
    });
  },

  practice: (
    courseId: string,
    payload: {topic: string; weakAreas?: string[]; questionCount?: number},
  ) => {
    const weakAreas = payload.weakAreas?.map(w => w.trim()).filter(Boolean).slice(0, 10);
    const questionCount =
      payload.questionCount !== undefined
        ? Math.max(1, Math.min(20, Math.round(payload.questionCount)))
        : undefined;
    return request<AiPracticeResponse>(`/courses/${encodeURIComponent(courseId)}/ai/practice`, {
      method: 'POST',
      timeoutMs: AI_TIMEOUT_MS,
      body: {
        topic: payload.topic.trim().slice(0, 200),
        ...(weakAreas?.length ? {weakAreas} : {}),
        ...(questionCount !== undefined ? {questionCount} : {}),
      },
    });
  },

  studyPlan: (
    courseId: string,
    payload: {
      goal: string;
      deadline: string;
      freeHoursPerWeek: number;
      missedSessions?: string[];
      changingGoalOrDeadline?: boolean;
    },
  ) =>
    request<AiStudyPlanResponse>(`/courses/${encodeURIComponent(courseId)}/ai/study-plan`, {
      method: 'POST',
      timeoutMs: AI_TIMEOUT_MS,
      body: {
        goal: payload.goal.trim().slice(0, 500),
        deadline: payload.deadline.trim(),
        freeHoursPerWeek: Math.max(0.5, Math.min(168, payload.freeHoursPerWeek)),
        ...(payload.missedSessions?.length ? {missedSessions: payload.missedSessions} : {}),
        ...(payload.changingGoalOrDeadline !== undefined
          ? {changingGoalOrDeadline: payload.changingGoalOrDeadline}
          : {}),
      },
    }),

  courseBuilder: (courseId: string, payload: {rawText: string; targetAudience?: string}) => {
    const targetAudience = payload.targetAudience?.trim().slice(0, 300);
    return request<AiCourseBuilderResponse>(
      `/courses/${encodeURIComponent(courseId)}/ai/course-builder`,
      {
        method: 'POST',
        timeoutMs: AI_TIMEOUT_MS,
        body: {
          rawText: payload.rawText.trim().slice(0, 60000),
          ...(targetAudience ? {targetAudience} : {}),
        },
      },
    );
  },

  indexCourseKnowledge: (courseId: string) =>
    request<AiKnowledgeResponse>(`/courses/${encodeURIComponent(courseId)}/ai/knowledge`, {
      method: 'POST',
      timeoutMs: AI_TIMEOUT_MS,
    }),
};
