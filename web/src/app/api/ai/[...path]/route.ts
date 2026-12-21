import { NextRequest, NextResponse } from 'next/server';

const AI_BASE = (process.env.AI_SERVICE_URL ?? 'https://13-61-198-227.sslip.io').replace(/\/$/, '');
const ALLOWED_PREFIXES = new Set(['health', 'ingest', 'chat', 'practice', 'study-plan', 'course-builder']);

async function forward(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (!path.length || !ALLOWED_PREFIXES.has(path[0])) {
    return NextResponse.json({ detail: 'Not found' }, { status: 404 });
  }
  const target = `${AI_BASE}/${path.map(encodeURIComponent).join('/')}`;
  const init: RequestInit = {
    method: req.method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const body = await req.text();
    if (body) init.body = body;
  }
  try {
    const res = await fetch(target, init);
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
    });
  } catch {
    return NextResponse.json({ detail: 'AI service is temporarily unavailable.' }, { status: 502 });
  }
}

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forward(req, context);
}

export async function POST(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forward(req, context);
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return forward(req, context);
}
