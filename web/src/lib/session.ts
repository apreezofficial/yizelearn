'use client';

import {useSyncExternalStore} from 'react';

// Talks to the yizelearn auth API through the same-origin /yz proxy and keeps the signed-in session in this browser.
// The session is strictly necessary for being signed in, so it is stored without asking for cookie consent.
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type SessionUser = {id: string; fullName: string; email: string; role: 'learner' | 'instructor' | 'manager' | 'admin'; avatarUrl: string | null; landing: string; emailVerified: boolean};
export type Session = {accessToken: string; refreshToken: string; expiresAt: number; user: SessionUser};
type Tokens = {accessToken: string; refreshToken: string; expiresIn: number; user: SessionUser};
export type AuthResult = {status: 'authenticated'; user: SessionUser} | {status: 'mfa_required'; challengeToken: string};

/** An API error with a message safe to show to the visitor, the stable code, and per-field messages. */
export class ApiProblem extends Error {
  constructor(public status: number, public code: string, message: string, public fields: Record<string, string> = {}) { super(message); }
}

const FRIENDLY: Record<string, string> = {
  invalid_credentials: 'That email and password do not match.',
  email_not_verified: 'Please confirm your email first. We can send the code again.',
  account_suspended: 'This account has been suspended. Contact support for help.',
  account_locked: 'Too many wrong attempts. Wait a few minutes and try again.',
  email_taken: 'An account with this email already exists. Log in instead.',
  code_invalid: 'That code is not right. Check it and try again.',
  link_expired: 'That code has expired. Ask for a new one.',
  weak_password: 'Choose a stronger password with at least 8 characters.',
  mfa_code_invalid: 'That code is not right. Check your authenticator app.',
  mfa_challenge_expired: 'That took too long. Log in again.',
  not_implemented: 'This feature is not available from the service yet.',
  not_enrolled: 'You need to enroll in this course first.',
  already_enrolled: 'You are already enrolled. Open My courses to continue.',
  lesson_locked: 'Complete the required lessons or assessments to unlock this lesson.',
  course_not_purchasable: 'This course cannot be purchased right now.',
  promo_invalid: 'That promo code is not valid.',
  promo_expired: 'That promo code has expired.',
  validation_failed: 'Please check the highlighted details and try again.',
  oauth_state_mismatch: 'That provider sign-in expired or was already used. Please try again.',
  sso_not_configured: 'Google sign-in is currently unavailable. Please try again later or sign in with email.',
  provider_unavailable: 'The provider did not respond. Please try again in a moment.',
  application_pending: 'You already have an application waiting for review.',
  invalid_state: 'That changed while you were looking. Reload the page and try again.',
  join_not_open: 'The class is not open yet. It opens 10 minutes before the start, once your instructor is in.',
  join_closed: 'This class has ended.',
  live_provider_not_connected: 'Live classes are not set up yet.',
  no_live_host_available: 'Every live room is taken at that time. Pick another time.',
  session_in_past: 'Choose a start time in the future.',
  class_full: 'This class is full.',
  already_booked: 'You have already booked this class.',
  booking_closed: 'Booking for this class has closed.',
  step_up_required: 'Confirm your password to continue.',
  refund_not_eligible: 'This purchase cannot be refunded under the refund policy.',
  refund_already_requested: 'A refund has already been requested for this course.',
  refund_already_processed: 'This course has already been refunded.',
  privacy_request_exists: 'You already have a request like this waiting.',
  privacy_request_closed: 'This request has already been handled. Reload the page.',
  deletion_blocked: 'This account cannot be deleted: it is the only administrator.',
  lesson_has_progress: 'Learners have already worked on this. Hide the lesson instead: untick “Include this lesson” and save.',
  module_not_empty: 'Delete the lessons in this section first.',
  receipt_not_available: 'The receipt is not ready yet. Try again in a minute.',
  course_not_in_review: 'This course is no longer waiting for review. Reload the page.',
};

async function call<T>(path: string, init: {method?: string; body?: unknown; token?: string; stepUpToken?: string; idempotent?: boolean; idempotencyKey?: string; signal?: AbortSignal; timeoutMs?: number} = {}): Promise<T> {
  const headers: Record<string, string> = {Accept: 'application/json'};
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  if (init.stepUpToken) headers['X-Step-Up-Token'] = init.stepUpToken;
  if (init.idempotent || init.idempotencyKey) headers['Idempotency-Key'] = init.idempotencyKey ?? crypto.randomUUID();
  let res: Response;
  try { res = await fetch(`/yz${path}`, {signal: init.signal ?? AbortSignal.timeout(init.timeoutMs ?? 15000), method: init.method ?? 'POST', headers, body: init.body !== undefined ? JSON.stringify(init.body) : undefined}); }
  catch (error) { if (init.signal?.aborted) throw error; throw new ApiProblem(0, 'network', 'We could not reach yizelearn. Check your connection and try again.'); }
  const json = res.headers.get('content-type')?.includes('json') ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    const p = json as {code?: string; title?: string; detail?: string; errors?: {field: string; message: string}[]};
    const fields = Object.fromEntries((p.errors ?? []).map(e => [e.field, e.message]));
    const fieldSummary = (p.errors ?? []).map(e => `${e.field.replaceAll('.', ' › ')}: ${e.message}`).join(' · ');
    const message =
      fieldSummary ||
      (p.code === 'validation_failed' && p.detail ? p.detail : undefined) ||
      FRIENDLY[p.code ?? ''] ||
      p.detail ||
      (res.status === 429 ? 'Too many tries. Wait a minute and try again.' : res.status === 404 ? 'This information is not available from the service.' : res.status === 501 ? 'This feature is not available from the service yet.' : 'Something went wrong. Please try again.');
    throw new ApiProblem(res.status, p.code ?? 'error', message, fields);
  }
  return json as T;
}

// ---- the stored session
const KEY = 'yz-session';
const listeners = new Set<() => void>();
let snap: Session | null = null;
let lastRaw: string | null = null;

function read(): Session | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage blocked: keep the in-memory session */ return snap; }
  if (raw !== lastRaw) { lastRaw = raw; try { snap = raw ? (JSON.parse(raw) as Session) : null; } catch { snap = null; } }
  return snap;
}
const subscribe = (fn: () => void) => { listeners.add(fn); window.addEventListener('storage', fn); return () => { listeners.delete(fn); window.removeEventListener('storage', fn); }; };
function write(s: Session | null) {
  snap = s; lastRaw = s ? JSON.stringify(s) : null;
  try { if (s) localStorage.setItem(KEY, lastRaw!); else localStorage.removeItem(KEY); } catch { /* this visit only */ }
  listeners.forEach(fn => fn());
}
export const useSession = () => useSyncExternalStore(subscribe, read, () => null);

const keep = (t: Tokens): SessionUser => {
  write({accessToken: t.accessToken, refreshToken: t.refreshToken, expiresAt: Date.now() + t.expiresIn * 1000, user: t.user});
  return t.user;
};
const finish = (r: {status: string; tokens?: Tokens; mfa?: {challengeToken: string}}): AuthResult =>
  r.status === 'mfa_required' && r.mfa ? {status: 'mfa_required', challengeToken: r.mfa.challengeToken} : {status: 'authenticated', user: keep(r.tokens!)};

// ---- calls
let termsVersion: string | null = null;
async function currentTermsVersion() {
  if (termsVersion) return termsVersion;
  termsVersion = (await call<{termsVersion: string}>('/config', {method: 'GET'})).termsVersion;
  return termsVersion;
}

export async function signUp(v: {fullName: string; email: string; password: string}) {
  return call<{userId: string; emailVerificationRequired: boolean; sentTo: string; resendAvailableAt: string}>('/auth/signup', {
    body: {...v, termsAccepted: true, termsVersion: await currentTermsVersion(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, locale: navigator.language.match(/^[a-z]{2}(-[A-Z]{2})?$/) ? navigator.language : 'en'},
    idempotent: true,
  });
}
export const logIn = async (email: string, password: string) => finish(await call('/auth/login', {body: {email, password, deviceName: 'Web browser', platform: 'web'}}));
export const verifyEmail = async (email: string, code: string) => finish(await call('/auth/verify-email', {body: {email, code}}));
export const mfaVerify = async (challengeToken: string, code: string) => finish(await call('/auth/mfa/verify', {body: {challengeToken, code}}));
export const resendCode = (email: string) => call<void>('/auth/verify-email/resend', {body: {email}});
export const forgotPassword = (email: string) => call<void>('/auth/password/forgot', {body: {email}});
export const resetPassword = (email: string, code: string, newPassword: string) => call<void>('/auth/password/reset', {body: {email, code, newPassword}});

// ---- Google sign-in: authorization code + PKCE through the API. The verifier stays in this tab's sessionStorage.
const FLOW = 'yz-google-flow';
const b64url = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Sends the browser to the federated provider (Google, Apple, Microsoft, or SSO). Comes back to /auth/callback. */
export async function startFederated(provider: 'google' | 'apple' | 'microsoft' | 'sso' = 'google', email?: string) {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const codeChallenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const redirectUri = `${location.origin}/auth/callback`;
  const r = await call<{authorizeUrl: string; state: string}>('/auth/federated/start', {
    body: {provider, redirectUri, codeChallenge, state: b64url(crypto.getRandomValues(new Uint8Array(16))), ...(email ? {email} : {})},
  });
  sessionStorage.setItem(FLOW, JSON.stringify({verifier, state: r.state, redirectUri, provider}));
  location.assign(r.authorizeUrl);
}

export const startGoogle = () => startFederated('google');
export async function acceptInvitation(token: string, input: {fullName: string; password?: string}) {
  return finish(await call(`/auth/invitations/${encodeURIComponent(token)}/accept`, {body: {...input, termsAccepted: true, termsVersion: await currentTermsVersion()}}));
}

/** Runs once on /auth/callback with its query: the state must be the one this tab started (CSRF), then the API trades the code. */
export async function finishGoogle(q: URLSearchParams): Promise<AuthResult> {
  let flow: {verifier: string; state: string; redirectUri: string} | null = null;
  try { flow = JSON.parse(sessionStorage.getItem(FLOW) ?? 'null'); sessionStorage.removeItem(FLOW); } catch { /* storage blocked */ }
  const denied = q.get('error');
  if (denied) throw new ApiProblem(400, denied, denied === 'access_denied' ? 'Provider sign-in was cancelled.' : 'The provider could not sign you in. Please try again.');
  const code = q.get('code'), state = q.get('state');
  if (!flow || !code || flow.state !== state) throw new ApiProblem(400, 'oauth_state_mismatch', FRIENDLY.oauth_state_mismatch);
  return finish(await call('/auth/federated/exchange', {body: {code, codeVerifier: flow.verifier, redirectUri: flow.redirectUri, state}}));
}

export async function logOut() {
  await Promise.race([import('./firebase-push').then(m=>m.removePushToken()).catch(()=>{}),new Promise(resolve=>setTimeout(resolve,3000))]);
  const s = read();
  if(s){try{const device=sessionStorage.getItem(`yz-push-device:${s.user.id}`);if(device){await Promise.race([call(`/me/devices/${encodeURIComponent(device)}`,{method:'DELETE',token:s.accessToken}),new Promise(resolve=>setTimeout(resolve,3000))]);sessionStorage.removeItem(`yz-push-device:${s.user.id}`);}}catch{/* Server logout invalidates this session regardless. */}}
  write(null);
  if (s) { try { await call<void>('/auth/logout', {token: s.accessToken, body: {refreshToken: s.refreshToken}}); } catch { /* already signed out here */ } }
}

export const getSession = read;
let refreshing: Promise<Session | null> | null = null;
async function refreshSession(): Promise<Session | null> {
  if (refreshing) return refreshing;
  const initial = read();
  if (!initial) return null;
  const rotate = async (): Promise<Session | null> => {
    const current = read();
    if (!current) return null;
    // Another tab may have rotated while this tab was waiting for the lock.
    if (current.refreshToken !== initial.refreshToken) return current;
    try {
      const tokens = await call<Tokens>('/auth/refresh', {body: {refreshToken: current.refreshToken}});
      if (read()?.refreshToken !== current.refreshToken) return read();
      keep(tokens);
      return read();
    } catch (error) {
      if (error instanceof ApiProblem && [401, 403].includes(error.status) && read()?.refreshToken === current.refreshToken) write(null);
      throw error;
    }
  };
  refreshing = (async () => {
    if (typeof navigator !== 'undefined' && navigator.locks) return await navigator.locks.request('yz-session-refresh', rotate);
    return await rotate();
  })().finally(() => {refreshing = null;});
  return refreshing;
}
// Refunds, account deletion and other sensitive actions answer step_up_required until the password is given again.
// The mounted <StepUpPrompt/> asks for it, and the request is sent once more with the short-lived token.
let askStepUp: (() => Promise<string | null>) | null = null;
export function onStepUp(ask: () => Promise<string | null>) {
  askStepUp = ask;
  return () => { if (askStepUp === ask) askStepUp = null; };
}

/** A 401 means the session ended, except when it is about a password or code the person just typed. */
const signedOut = (error: unknown) => error instanceof ApiProblem && error.status === 401 && !['invalid_credentials', 'mfa_code_invalid'].includes(error.code);

export async function apiRequest<T>(path: string, init: {method?: string; body?: unknown; auth?: boolean; stepUpToken?: string; idempotent?: boolean; idempotencyKey?: string; signal?: AbortSignal; timeoutMs?: number} = {}): Promise<T> {
  let session = read();
  if (init.auth && !session) throw new ApiProblem(401, 'unauthenticated', 'Please log in to continue.');
  if (init.auth && session && session.expiresAt <= Date.now() + 30000) session = await refreshSession();
  const key = init.idempotencyKey ?? (init.idempotent ? crypto.randomUUID() : undefined);
  const options = {...init, method: init.method ?? 'GET', idempotencyKey: key};
  const send = async () => {
    try {return await call<T>(path, {...options, token: init.auth ? session?.accessToken : undefined});}
    catch (error) {
      if (!init.auth || !signedOut(error)) throw error;
      const fresh = await refreshSession();
      if (!fresh) throw error;
      try {return await call<T>(path, {...options, token: fresh.accessToken});}
      catch (retryError) {if (signedOut(retryError)) write(null); throw retryError;}
    }
  };
  try {return await send();}
  catch (error) {
    if (!(error instanceof ApiProblem) || error.code !== 'step_up_required' || init.stepUpToken || !askStepUp) throw error;
    const stepUpToken = await askStepUp();
    if (!stepUpToken) throw error;
    // the refused request changed nothing, so it goes again under a new idempotency key
    return apiRequest<T>(path, {...init, stepUpToken, idempotencyKey: init.idempotent ? undefined : init.idempotencyKey});
  }
}
export function updateSessionUser(user: Partial<SessionUser>) {const current = read(); if (current) write({...current, user: {...current.user, ...user}});}
