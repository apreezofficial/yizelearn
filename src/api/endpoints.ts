import {disconnectPush} from '../realtime/useFirebaseNotifications';
import {createPkcePair, MOBILE_OAUTH_REDIRECT, runAuthBrowserSession, type OAuthProvider} from '../auth/oauth';
import {ApiError, request} from './client';
import type {ApiAuthResult, ApiCart, ApiCategory, ApiCourseCard, ApiCourseDetail, ApiCurriculum, ApiEnrollment, ApiHomeFeed, ApiReviews, ApiTokens, Page} from './contract';
import {session} from './session';
import {toUser} from './mappers';
import type {AssignmentSubmission, Course, DashboardSummary, Lesson, Module, Paginated, Payment, User} from './types';

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const parts = Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

// ---------------------------------------------------------------------------------------------------------------
// Account: email and password, an emailed 6-digit code to confirm a new email, two-step when it is on.
export type SignInResult = {status: 'signed-in'; user: User} | {status: 'two-step'; challengeToken: string};

async function finishAuth(result: ApiAuthResult): Promise<SignInResult> {
  if (result.status === 'mfa_required') return {status: 'two-step', challengeToken: result.mfa.challengeToken};
  await session.set(result.tokens);
  return {status: 'signed-in', user: toUser(result.tokens.user)};
}

export const authApi = {
  signUp: (v: {fullName: string; email: string; password: string; termsVersion?: string}) => request<{userId: string; emailVerificationRequired: boolean; sentTo: string; resendAvailableAt: string}>('/auth/signup', {
    method: 'POST', idempotent: true, anonymous: true,
    body: {fullName: v.fullName, email: v.email, password: v.password, termsAccepted: true, termsVersion: v.termsVersion ?? '1.0', locale: 'en'},
  }),
  logIn: async (email: string, password: string) => finishAuth(await request<ApiAuthResult>('/auth/login', {method: 'POST', anonymous: true, body: {email, password, deviceName: 'yizelearn app', platform: 'ios'}})),
  verifyEmail: async (email: string, code: string) => finishAuth(await request<ApiAuthResult>('/auth/verify-email', {method: 'POST', anonymous: true, body: {email, code}})),
  mfaVerify: async (challengeToken: string, code: string) => finishAuth(await request<ApiAuthResult>('/auth/mfa/verify', {method: 'POST', anonymous: true, body: {challengeToken, code}})),
  resendCode: (email: string) => request<void>('/auth/verify-email/resend', {method: 'POST', anonymous: true, body: {email}}),
  forgotPassword: (email: string) => request<void>('/auth/password/forgot', {method: 'POST', anonymous: true, body: {email}}),
  resetPassword: (email: string, code: string, newPassword: string) => request<void>('/auth/password/reset', {method: 'POST', anonymous: true, body: {email, code, newPassword}}),
  ssoDiscover: (email: string) => request<{available: boolean; connectionId?: string | null; name?: string | null; protocol?: string | null}>('/auth/sso/discover', {method: 'POST', anonymous: true, body: {email}}),
  federatedSignIn: async (provider: OAuthProvider, email?: string): Promise<SignInResult> => {
    const {codeVerifier, codeChallenge, state} = createPkcePair();
    const started = await request<{authorizeUrl: string; state: string}>('/auth/federated/start', {
      method: 'POST',
      anonymous: true,
      body: {
        provider,
        redirectUri: MOBILE_OAUTH_REDIRECT,
        codeChallenge,
        state,
        ...(email ? {email} : {}),
      },
    });
    const callback = await runAuthBrowserSession(started.authorizeUrl, started.state);
    return finishAuth(
      await request<ApiAuthResult>('/auth/federated/exchange', {
        method: 'POST',
        anonymous: true,
        body: {
          code: callback.code,
          codeVerifier,
          redirectUri: MOBILE_OAUTH_REDIRECT,
          state: callback.state,
        },
      }),
    );
  },
  me: async (): Promise<User> => {
    const m = await request<{id: string; fullName: string; email: string; role: 'learner' | 'instructor' | 'manager' | 'admin'; avatarUrl: string | null; emailVerified: boolean; landing?: string}>('/me');
    return toUser({...m, landing: m.landing ?? 'learner_home'});
  },
  logout: async () => {
    await disconnectPush();
    const tokens = session.get();
    try { if (tokens) await request<void>('/auth/logout', {method: 'POST', body: {refreshToken: tokens.refreshToken}}); } catch { /* signed out here either way */ }
    await session.clear();
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Catalogue (public: works signed out)
export type CourseQuery = {q?: string; category?: string; level?: string; ratingMin?: number; priceMin?: number; priceMax?: number; freeOnly?: boolean; sort?: 'popular' | 'newest' | 'rating' | 'price_asc' | 'price_desc'; limit?: number; cursor?: string};

export type PublicInstructorProfile = {
  id: string;
  fullName: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  website: string | null;
  links: {label: string; url: string}[];
  stats: {coursesCount: number; learnersCount: number; ratingAvg: number | null; ratingCount: number; reviewCount: number};
};

export const catalogApi = {
  categories: () => request<Page<ApiCategory>>(`/categories${qs({limit: 100})}`, {anonymous: !session.isSignedIn()}),
  courses: (query: CourseQuery = {}) => request<Page<ApiCourseCard>>(`/courses${qs({limit: 50, ...query})}`),
  suggestions: (q: string) => request<Page<{text: string; kind: 'query' | 'course' | 'category'; id?: string}>>(`/courses/suggestions${qs({q, limit: 6})}`),
  course: (id: string) => request<ApiCourseDetail>(`/courses/${id}`),
  curriculum: (id: string) => request<ApiCurriculum>(`/courses/${id}/curriculum`),
  reviews: (id: string, limit = 10) => request<ApiReviews>(`/courses/${id}/reviews${qs({limit})}`),
  similar: (id: string) => request<Page<ApiCourseCard>>(`/courses/${id}/similar${qs({limit: 6})}`),
  instructor: (id: string) => request<PublicInstructorProfile>(`/instructors/${encodeURIComponent(id)}`, {anonymous: !session.isSignedIn()}),
  instructorCourses: (id: string) => request<Page<ApiCourseCard>>(`/instructors/${encodeURIComponent(id)}/courses${qs({limit: 20})}`, {anonymous: !session.isSignedIn()}),
};

// ---------------------------------------------------------------------------------------------------------------
// Saved courses and the cart live on the server once you are signed in.
export const wishlistApi = {
  list: () => request<Page<ApiCourseCard>>(`/me/wishlist${qs({limit: 100})}`),
  add: (courseId: string) => request<void>(`/me/wishlist/${courseId}`, {method: 'PUT'}),
  remove: (courseId: string) => request<void>(`/me/wishlist/${courseId}`, {method: 'DELETE'}),
};

export const cartApi = {
  get: () => request<ApiCart>('/me/cart'),
  add: (courseId: string) => request<ApiCart>('/me/cart/items', {method: 'POST', body: {courseId}}),
  remove: (courseId: string) => request<ApiCart>(`/me/cart/items/${courseId}`, {method: 'DELETE'}),
  saveForLater: (courseId: string) => request<ApiCart>(`/me/cart/items/${courseId}/save-for-later`, {method: 'POST'}),
  moveToCart: (courseId: string) => request<ApiCart>(`/me/cart/saved/${courseId}/move-to-cart`, {method: 'POST'}),
  applyPromo: (code: string) => request<ApiCart>('/me/cart/promo', {method: 'POST', body: {code}}),
  removePromo: () => request<ApiCart>('/me/cart/promo', {method: 'DELETE'}),
  /** After signing in, fold the cart you built as a guest into your account. */
  merge: (courseIds: string[], savedCourseIds: string[] = [], promoCode?: string) => request<ApiCart>('/me/cart/merge', {method: 'POST', body: {courseIds, savedCourseIds, promoCode}}),
  /** Price a guest cart on the server (no account needed). */
  quote: (courseIds: string[], promoCode?: string) => request<{items: unknown[]; promo: ApiCart['promo']; subtotal: ApiCart['subtotal']; discount: ApiCart['discount']; total: ApiCart['total']}>('/cart/quote', {method: 'POST', anonymous: true, body: {courseIds, promoCode}}),
};

// ---------------------------------------------------------------------------------------------------------------
// Learning
export type PlaybackInfo = {
  lessonId: string;
  hlsUrl: string;
  expiresAt: string;
  durationSec: number;
  resumePositionSec: number;
  cookies?: {name: string; value: string; domain: string; path: string; expiresAt: string}[];
};

export type LessonDetailApi = {
  id: string;
  title: string;
  type: 'video' | 'document' | 'quiz' | 'assignment';
  module: {id: string; title: string};
  boardNotes: string[];
  hasResources?: boolean;
  document?: {fileName: string; sizeBytes: number; contentType: string; downloadUrl: string} | null;
  quizId?: string | null;
  assignmentId?: string | null;
  state?: 'not_started' | 'in_progress' | 'completed';
  nextLessonId?: string | null;
};
export type LessonResourceApi = {id: string; title: string; fileName: string; downloadUrl: string};

export type CertificationProgressApi = {
  enrollmentId: string;
  courseId: string;
  steps: {key: string; status: string; detail?: string | null}[];
  lessonsCompletedAt: string | null;
  liveClassAttended: boolean;
  assessmentsPassed: number;
  assessmentsRequired: number;
  signedOff: boolean;
  signedOffAt: string | null;
  certificate: {id: string; code: string} | null;
};

export type CompleteLessonResult = {
  lessonId: string;
  state: 'locked' | 'not_started' | 'current' | 'completed';
  courseProgressPct: number;
  completedLessons: number;
  totalLessons: number;
  nextLessonId: string | null;
  moduleQuizUnlocked: boolean;
  courseCompleted: boolean;
  certification: CertificationProgressApi | null;
};

export type CertificationRulesApi = {
  classSizeMin: number;
  classSizeMax: number;
  assessmentsRequired: number;
  signoffRequired: boolean;
  attendancePct: number;
};

export const configApi = {
  get: () => request<{currency?: string; currencies?: string[]; certification?: CertificationRulesApi}>('/config', {anonymous: true}),
};

export const learningApi = {
  home: () => request<ApiHomeFeed>('/me/home'),
  enrollments: (status?: 'in_progress' | 'completed') => request<Page<ApiEnrollment>>(`/me/enrollments${qs({limit: 100, status})}`),
  certification: (enrollmentId: string) => request<CertificationProgressApi>(`/me/enrollments/${encodeURIComponent(enrollmentId)}/certification`),
  playback: (lessonId: string) => request<PlaybackInfo>(`/lessons/${lessonId}/playback`, {anonymous: !session.isSignedIn()}),
  lessonDetail: (lessonId: string) => request<LessonDetailApi>(`/lessons/${encodeURIComponent(lessonId)}`),
  lessonResources: (lessonId: string) => request<Page<LessonResourceApi>>(`/lessons/${encodeURIComponent(lessonId)}/resources`),
  lessonDiscussion: (lessonId: string) => request<Page<DiscussionThreadItem>>(`/lessons/${encodeURIComponent(lessonId)}/discussion?limit=30`),
  postLessonDiscussion: (lessonId: string, body: string, title?: string) =>
    request<DiscussionThreadItem>(`/lessons/${encodeURIComponent(lessonId)}/discussion`, {method: 'POST', body: {body, ...(title ? {title} : {})}}),
  saveProgress: (lessonId: string, positionSec: number, playedSecDelta: number) =>
    request<void>(`/lessons/${encodeURIComponent(lessonId)}/progress`, {method: 'PUT', body: {positionSec, playedSecDelta}}),
  lesson: (_courseId: string, lessonId: string) => request<Lesson>(`/lessons/${lessonId}`),
  completeLesson: (_courseId: string, lessonId: string) => request<CompleteLessonResult>(`/lessons/${encodeURIComponent(lessonId)}/complete`, {method: 'POST'}),
};

// ---------------------------------------------------------------------------------------------------------------
// "Report app issue" sends general feedback. It needs an account; screenshots are not uploaded yet.
export type IssueReport = {message: string; screenshot?: string; page: string};
export const supportApi = {
  reportIssue: (report: IssueReport) => {
    if (!session.isSignedIn()) return Promise.reject(new ApiError('Log in to send a report, or email support.', 401));
    return request<void>('/feedback', {method: 'POST', body: {message: `[${report.page}] ${report.message}`.slice(0, 2000), category: 'bug', source: 'app_settings', contactOk: true}});
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Help centre, support tickets, privacy requests and receipts.
export type HelpCategory = {id: string; slug: string; name: string; iconKey: string | null; articleCount: number};
export type HelpArticleCard = {id: string; title: string; category?: {id: string; name: string}; readMinutes?: number; lead?: string | null};
export type HelpBlock = {type: string; text?: string | null; level?: number; items?: string[]; tone?: string};
export type HelpArticle = HelpArticleCard & {blocks: HelpBlock[]; shareUrl: string};
export type TicketTopic = 'payments' | 'account' | 'courses' | 'certificates' | 'quizzes_and_grades' | 'technical' | 'course_upload' | 'other';
export type PaymentReceipt = {id: string; orderId: string; number: number; issuedAt: string; total: {amountMinor: number; currency: string}; method: string; cardLast4: string | null; pdfUrl: string | null; emailedAt: string | null};
export type OrderSummary = {id: string; number: number; status: string; itemCount: number; titles: string[]; total: {amountMinor: number; currency: string}; paymentMethod: string | null; cardLast4: string | null; createdAt: string; receiptAvailable: boolean};
export type PrivacyRequest = {id: string; type: 'data_export' | 'delete_account'; status: 'open' | 'done'; dueAt: string; downloadUrl: string | null};

export const helpApi = {
  categories: () => request<Page<HelpCategory>>(`/help/categories${qs({limit: 50, audience: 'learner'})}`, {anonymous: !session.isSignedIn()}),
  articles: (query: {q?: string; categoryId?: string} = {}) => request<Page<HelpArticleCard>>(query.categoryId ? `/help/categories/${query.categoryId}/articles${qs({limit: 50})}` : `/help/articles${qs({limit: 50, q: query.q, audience: 'learner'})}`, {anonymous: !session.isSignedIn()}),
  article: (id: string) => request<HelpArticle>(`/help/articles/${id}`, {anonymous: !session.isSignedIn()}),
  rate: (id: string, helpful: boolean) => request<void>(`/help/articles/${id}/feedback`, {method: 'POST', body: {helpful}}),
};
export const ticketsApi = {
  topics: () => request<Page<{key: TicketTopic; label: string}>>('/support/topics'),
  create: (v: {topic: TicketTopic; subject: string; message: string}) => request<{id: string; number: number}>('/support/tickets', {method: 'POST', idempotent: true, body: v}),
};
export type MeProfile = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: string;
  avatarUrl: string | null;
  createdAt: string;
};
export type NotificationPrefItem = {type: string; enabled: boolean; mandatory?: boolean};

export type LinkedIdentity = {provider: string; email: string | null; linkedAt: string};

export type CertificateItem = {
  id: string;
  code: string;
  courseId: string;
  courseTitle: string;
  learnerName: string;
  scorePct: number | null;
  issuedAt: string;
  style: string;
  status: string;
  instructorName: string | null;
  pdfReady: boolean;
};
export type GradeItemApi = {
  id: string;
  courseId: string;
  courseTitle: string;
  itemType: string;
  itemId: string;
  title: string;
  scorePct: number | null;
  score: number | null;
  maxScore: number | null;
  status: 'graded' | 'pending';
  gradedAt: string | null;
};
export type ConversationApi = {
  id: string;
  kind: 'direct' | 'support';
  counterpart: {id: string | null; fullName: string; initials: string; avatarUrl: string | null; kind?: string};
  courseId: string | null;
  ticketId: string | null;
  lastMessage: {text: string; sentAt: string} | null;
  unread: boolean;
  unreadCount: number;
  updatedAt: string;
};
export type MessageApi = {
  id: string;
  conversationId: string;
  senderId: string | null;
  senderName: string | null;
  text: string;
  sentAt: string;
  clientMessageId: string | null;
  isMine: boolean;
  readAt: string | null;
};

export const messagesApi = {
  list: () => request<Page<ConversationApi>>('/conversations?limit=50'),
  messages: (conversationId: string) => request<Page<MessageApi>>(`/conversations/${encodeURIComponent(conversationId)}/messages?limit=50`),
  send: (conversationId: string, text: string) =>
    request<MessageApi>(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      body: {text, clientMessageId: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`},
    }),
};

export const accountApi = {
  profile: () => request<MeProfile>('/me'),
  updateProfile: (body: {fullName: string; phone?: string | null}) => request<MeProfile>('/me', {method: 'PATCH', body}),
  notificationPreferences: () => request<{items: NotificationPrefItem[]}>('/me/notification-preferences'),
  updateNotificationPreference: (type: string, enabled: boolean) =>
    request<void>('/me/notification-preferences', {method: 'PUT', body: {items: [{type, enabled}]}}),
  certificates: () => request<Page<CertificateItem>>('/me/certificates?limit=50'),
  certificateDownload: (id: string) => request<{downloadUrl: string}>(`/me/certificates/${encodeURIComponent(id)}/download`),
  grades: () => request<Page<GradeItemApi>>('/me/grades?limit=100'),
  identities: () => request<Page<LinkedIdentity>>('/me/identities'),
  linkIdentity: async (provider: 'google' | 'apple' | 'microsoft' | 'sso'): Promise<LinkedIdentity> => {
    const {codeVerifier, codeChallenge, state} = createPkcePair();
    const started = await request<{authorizeUrl: string; state: string}>(`/me/identities/${encodeURIComponent(provider)}/link`, {
      method: 'POST',
      body: {redirectUri: MOBILE_OAUTH_REDIRECT, codeChallenge, state},
    });
    const callback = await runAuthBrowserSession(started.authorizeUrl, started.state);
    return request<LinkedIdentity>(`/me/identities/${encodeURIComponent(provider)}/link/complete`, {
      method: 'POST',
      body: {code: callback.code, codeVerifier, redirectUri: MOBILE_OAUTH_REDIRECT, state: callback.state},
    });
  },
  unlinkIdentity: (provider: string) => request<void>(`/me/identities/${encodeURIComponent(provider)}`, {method: 'DELETE'}),
  orders: () => request<Page<OrderSummary>>(`/me/orders${qs({limit: 50})}`),
  cards: () => request<Page<{id: string; brand: string; last4: string; expMonth: number; expYear: number; isDefault?: boolean}>>('/me/payment-methods'),
  receipt: (orderId: string) => request<PaymentReceipt>(`/me/orders/${orderId}/receipt`),
  security: () => request<{twoStepEnabled: boolean; passwordChangedAt: string | null; sessions: {id: string; deviceName: string; city: string | null; country: string | null; lastActiveAt: string; isCurrent: boolean}[]}>('/me/security'),
  revokeOtherSessions: () => request<void>('/me/sessions/revoke-others', {method: 'POST'}),
  privacyRequest: (type: PrivacyRequest['type'], reason?: string) => request<PrivacyRequest>('/me/privacy-requests', {method: 'POST', idempotent: true, body: {type, reason}}),
};

// Paying for the cart. The server returns a hosted Paystack page; card details are entered there, never in the app.
export type OrderResult = {id: string; items?: {title: string}[]; number: number; total: {amountMinor: number; currency: string}; receiptAvailable: boolean; status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'partially_refunded'; payment?: {failureMessage?: string | null; next?: {authorizationUrl?: string | null; bankTransfer?: {bankName: string; accountName: string; accountNumber: string; amount: {amountMinor: number; currency: string}; reference: string; expiresAt: string} | null} | null} | null};
export const ordersApi = {
  create: (paymentMethod: 'card' | 'bank_transfer', key: string) => request<OrderResult>('/me/orders', {method: 'POST', headers: {'Idempotency-Key': key}, body: {paymentMethod, saveCard: false, returnUrl: 'yizelearn://payment'}}),
  get: (id: string) => request<OrderResult>(`/me/orders/${id}`),
  /** Poll every 2 seconds, up to a minute, until the payment settles. */
  settle: async (id: string): Promise<OrderResult> => {
    for (let i = 0; i < 30; i++) {
      await new Promise<void>(r => setTimeout(() => r(), 2000));
      const o = await request<OrderResult>(`/me/orders/${id}`);
      if (o.status !== 'pending') return o;
    }
    return request<OrderResult>(`/me/orders/${id}`);
  },
};

// File uploads: ask for an upload slot, send the bytes to the signed address, then confirm. Files up to the single-upload limit.
export type PickedFile = {uri: string; name: string; type: string; size: number};
export const uploadsApi = {
  upload: async (
    file: PickedFile,
    purpose: 'avatar' | 'assignment_submission' | 'ticket_attachment',
    resourceId?: string,
  ): Promise<string> => {
    const contentType = file.type || 'application/octet-stream';
    const bytes = await (await fetch(file.uri)).blob();
    const sizeBytes = file.size > 0 ? file.size : bytes.size;
    if (!sizeBytes || sizeBytes <= 0) throw new ApiError('Could not read the selected file.', 400);
    const slot = await request<{
      id: string;
      mode: 'single' | 'multipart';
      single?: {url: string; method: string; headers?: Record<string, string>; fields?: Record<string, string>};
    }>('/uploads', {
      method: 'POST',
      idempotent: true,
      body: {
        purpose,
        fileName: file.name || 'upload.bin',
        contentType,
        sizeBytes,
        ...(resourceId ? {resourceId} : {}),
      },
    });
    if (slot.mode !== 'single' || !slot.single) throw new ApiError('That file is too large to send from the app.', 413);
    const method = (slot.single.method || 'PUT').toUpperCase();
    let res: Response;
    if (method === 'POST') {
      const form = new FormData();
      for (const [k, v] of Object.entries(slot.single.fields ?? {})) {
        form.append(k, v);
      }
      form.append('file', {uri: file.uri, name: file.name || 'upload.bin', type: contentType} as unknown as Blob);
      res = await fetch(slot.single.url, {
        method: 'POST',
        headers: slot.single.headers,
        body: form,
      });
    } else {
      res = await fetch(slot.single.url, {
        method,
        headers: {'Content-Type': contentType, ...(slot.single.headers ?? {})},
        body: bytes,
      });
    }
    if (!res.ok) throw new ApiError('The upload did not finish. Try again.', res.status);
    await request<unknown>(`/uploads/${slot.id}/complete`, {method: 'POST', body: {}});
    return slot.id;
  },
  setAvatar: (uploadId: string) => request<{avatarUrl: string | null}>('/me/avatar', {method: 'PUT', body: {uploadId}}),
};

export type QuizInfoApi = {
  id: string;
  title: string;
  questionCount: number;
  passMarkPct: number;
  timeLimitMinutes: number | null;
  unlocked: boolean;
  lockedReason?: string | null;
  inProgressAttemptId?: string | null;
};

export type QuizQuestionApi = {
  id: string;
  position: number;
  prompt: string;
  type: 'single_choice' | 'multiple_choice' | 'true_false' | 'short_answer' | string;
  options: {id: string; text: string}[];
};

export type QuizResultApi = {
  scorePct: number;
  passed: boolean;
  correct: number;
  total: number;
  pendingManual?: boolean;
};

export type QuizAttemptApi = {
  id: string;
  deadlineAt: string | null;
  questions: QuizQuestionApi[];
  answers: {questionId: string; optionId?: string | null; text?: string | null}[];
  result: QuizResultApi | null;
};

export type AssignmentSubmissionApi = {
  id: string;
  attemptNo: number;
  status: string;
  score: number | null;
  maxScore: number | null;
  feedback: string | null;
  submittedAt?: string;
};

export type AssignmentApi = {
  id: string;
  title: string;
  brief: string;
  dueAt: string | null;
  maxAttempts: number | null;
  attemptsUsed: number;
  mySubmissions: AssignmentSubmissionApi[];
};

export const quizApi = {
  get: (quizId: string) => request<QuizInfoApi>(`/quizzes/${encodeURIComponent(quizId)}`),
  startAttempt: (quizId: string) =>
    request<QuizAttemptApi>(`/quizzes/${encodeURIComponent(quizId)}/attempts`, {method: 'POST', idempotent: true}),
  getAttempt: (attemptId: string) => request<QuizAttemptApi>(`/quiz-attempts/${encodeURIComponent(attemptId)}`),
  saveAnswer: (attemptId: string, questionId: string, body: {optionId?: string; text?: string; answeredAt: string}) =>
    request<void>(`/quiz-attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}`, {
      method: 'PUT',
      body,
    }),
  submitAttempt: (attemptId: string) =>
    request<QuizResultApi>(`/quiz-attempts/${encodeURIComponent(attemptId)}/submit`, {method: 'POST'}),
};

export const assignmentApi = {
  get: (assignmentId: string) => request<AssignmentApi>(`/assignments/${encodeURIComponent(assignmentId)}`),
  submit: (assignmentId: string, payload: {uploadIds: string[]; note: string}) =>
    request<AssignmentSubmissionApi>(`/assignments/${encodeURIComponent(assignmentId)}/submissions`, {
      method: 'POST',
      idempotent: true,
      body: payload,
    }),
};

// Instructor and admin placeholders, not wired to the new contract yet (they belong to the instructor and admin apps).
export type Organisation = {id: string; name: string; domain: string; kind: 'school' | 'work'; provider: string};
export const dashboardApi = { instructor: () => request<DashboardSummary>('/instructor/dashboard'), administrator: () => request<DashboardSummary>('/admin/dashboard') };
export const coursesApi = {
  list: (params?: {status?: string; page?: number}) => request<Paginated<Course>>(`/courses${params?.status ? `?status=${encodeURIComponent(params.status)}` : ''}`),
  get: (id: string) => request<Course>(`/courses/${id}`),
  modules: (id: string) => request<Module[]>(`/courses/${id}/modules`),
  create: (payload: Pick<Course, 'title'> & Partial<Course>) => request<Course>('/courses', {method: 'POST', body: payload}),
  update: (id: string, payload: Partial<Course>) => request<Course>(`/courses/${id}`, {method: 'PATCH', body: payload}),
};
export const gradingApi = { queue: () => request<Paginated<AssignmentSubmission>>('/grading/submissions'), get: (id: string) => request<AssignmentSubmission>(`/grading/submissions/${id}`), grade: (id: string, score: number, feedback: string) => request<AssignmentSubmission>(`/grading/submissions/${id}`, {method: 'POST', body: {score, feedback}}) };
export const usersApi = { list: (page = 1) => request<Paginated<User>>(`/users?page=${page}`), get: (id: string) => request<User>(`/users/${id}`), invite: (email: string, role: string) => request<void>('/users/invite', {method: 'POST', body: {email, role}}) };
export const paymentsApi = { list: () => request<Paginated<Payment>>('/payments'), checkout: (courseId: string, method: string) => request<{reference: string}>('/payments/checkout', {method: 'POST', body: {courseId, method}}) };
export const notificationsApi = { list: () => request<Paginated<{id: string; title: string; body: string; read: boolean}>>('/notifications'), markRead: (id: string) => request<void>(`/notifications/${id}/read`, {method: 'POST'}) };

export type InstructorCourseItem = {id: string; title: string; status: string; lessonCount?: number; learnersCount?: number};
export type DiscussionThreadItem = {
  id: string;
  lessonId: string;
  courseId: string;
  lessonTitle: string;
  title: string | null;
  body: string;
  author: {id: string; fullName: string; initials: string; avatarUrl: string | null};
  replyCount: number;
  hasInstructorReply: boolean;
  createdAt: string;
  isMine: boolean;
};
export type DiscussionReplyItem = {
  id: string;
  body: string;
  author: {id: string; fullName: string; initials: string; avatarUrl: string | null};
  isInstructor: boolean;
  isMe: boolean;
  createdAt: string;
};
export type DiscussionThreadDetail = {thread: DiscussionThreadItem; replies: DiscussionReplyItem[]};
export type AnnouncementItem = {
  id: string;
  title: string;
  body: string;
  audienceLabel: string;
  status: string;
  sendAt: string | null;
  sentAt: string | null;
  recipientCount: number;
  createdAt: string;
};
export type LiveSessionItem = {
  id: string;
  courseId: string | null;
  title: string;
  provider: 'zoom' | 'bbb';
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  startsAt: string;
  durationMin: number;
  capacity: number;
  bookedCount: number;
  seatsLeft: number;
};

export type InstructorDashboardData = {
  activeLearners?: {value: number};
  completion?: {value: number};
  toGrade?: {count: number; overdue?: number};
  engagement?: {date: string; value: number}[];
};
export type AdminDashboardData = {
  totalUsers?: number;
  newUsers7d?: number;
  courses?: {inReview?: number; published?: number};
  tickets?: {open?: number};
  attention?: {title: string; subtitle: string}[];
};
export type InstructorStudentItem = {
  id: string;
  learner: {id: string; fullName: string; email?: string};
  course: {id: string; title: string};
  progressPct: number;
  status: string;
};
export type InstructorSubmissionItem = {
  id: string;
  title: string;
  learner: {id: string; fullName: string};
  status: string;
  submittedAt: string;
  maxScore?: number;
  score?: number | null;
  feedback?: string | null;
};
export type InstructorCurriculumData = {
  modules: {
    id: string;
    title: string;
    lessons: {id: string; title: string; type: string; isPublished?: boolean; isPreview?: boolean}[];
  }[];
};

export const instructorApi = {
  dashboard: (range: '7d' | '30d' = '30d') => request<InstructorDashboardData>(`/instructor/dashboard?range=${range}`),
  courses: () => request<Page<InstructorCourseItem>>('/instructor/courses?limit=50'),
  createCourse: (title: string) => request<InstructorCourseItem>('/instructor/courses', {method: 'POST', body: {title}}),
  curriculum: (courseId: string) => request<InstructorCurriculumData>(`/instructor/courses/${encodeURIComponent(courseId)}/curriculum`),
  addModule: (courseId: string, title: string) => request<{id: string; title: string}>(`/instructor/courses/${encodeURIComponent(courseId)}/modules`, {method: 'POST', body: {title}}),
  addLesson: (moduleId: string, payload: {title: string; type: 'video' | 'document' | 'quiz' | 'assignment'}) =>
    request<{id: string; title: string}>(`/instructor/modules/${encodeURIComponent(moduleId)}/lessons`, {method: 'POST', body: payload}),
  students: () => request<Page<InstructorStudentItem>>('/instructor/students?limit=50'),
  submissions: () => request<Page<InstructorSubmissionItem>>('/instructor/submissions?limit=30'),
  submission: (id: string) => request<InstructorSubmissionItem>(`/instructor/submissions/${encodeURIComponent(id)}`),
  gradeSubmission: (id: string, score: number, feedback: string) =>
    request<InstructorSubmissionItem>(`/instructor/submissions/${encodeURIComponent(id)}/grade`, {method: 'PUT', body: {score, feedback}}),
  discussions: (params: {courseId?: string; unanswered?: boolean} = {}) =>
    request<Page<DiscussionThreadItem>>(`/instructor/discussions${qs({limit: 30, courseId: params.courseId, unanswered: params.unanswered || undefined})}`),
  discussion: (threadId: string) => request<DiscussionThreadDetail>(`/discussions/${encodeURIComponent(threadId)}`),
  replyDiscussion: (threadId: string, body: string) =>
    request<DiscussionReplyItem>(`/discussions/${encodeURIComponent(threadId)}/replies`, {method: 'POST', body: {body}}),
  deleteReply: (threadId: string, replyId: string) =>
    request<void>(`/discussions/${encodeURIComponent(threadId)}/replies/${encodeURIComponent(replyId)}`, {method: 'DELETE'}),
  announcements: (status?: string) =>
    request<Page<AnnouncementItem>>(`/instructor/announcements${qs({limit: 30, status})}`),
  announcement: (id: string) => request<AnnouncementItem>(`/instructor/announcements/${encodeURIComponent(id)}`),
  createAnnouncement: (payload: {courseId: string; title: string; body: string; sendAt?: string}) =>
    request<AnnouncementItem>('/instructor/announcements', {method: 'POST', body: payload}),
  liveSessions: () => request<Page<LiveSessionItem>>('/instructor/live-sessions?limit=30'),
  createLiveSession: (payload: {title: string; courseId: string; kind: 'general' | 'revision_class'; startsAt: string; durationMin: number; capacity: number}) =>
    request<LiveSessionItem>('/instructor/live-sessions', {method: 'POST', idempotent: true, body: payload}),
  endLiveSession: (id: string) => request<void>(`/instructor/live-sessions/${encodeURIComponent(id)}/end`, {method: 'POST'}),
  cancelLiveSession: (id: string) => request<void>(`/instructor/live-sessions/${encodeURIComponent(id)}/cancel`, {method: 'POST', body: {}}),
};

export const adminApi = {
  dashboard: () => request<AdminDashboardData>('/admin/dashboard'),
};

export type {ApiTokens};
