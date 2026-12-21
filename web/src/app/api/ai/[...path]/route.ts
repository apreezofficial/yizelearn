import { NextResponse } from 'next/server';

// Switched off on purpose (2026-12-21). This route used to pass any request straight to the Yizelearn AI Service, which has no login of its own,
// so anyone could read, add or delete course material and choose their own user, role and graded-quiz flag.
// The AI now goes through the yizelearn API (POST /v1/courses/{courseId}/ai/*), which checks who is asking. Do not forward to the AI service from here.
const off = () => NextResponse.json({ detail: 'The AI assistant is temporarily switched off.' }, { status: 503 });

export const GET = off;
export const POST = off;
export const DELETE = off;
