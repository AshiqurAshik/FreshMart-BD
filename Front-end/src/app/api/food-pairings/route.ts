import { NextRequest, NextResponse } from 'next/server';
import { proxyAiRequest } from '@/lib/ai-proxy';

export async function GET(request: NextRequest) {
  return proxyAiRequest(
    request,
    '/food-pairings',
    { method: 'GET' },
    {
      requireAuth: true,
      unauthorizedMessage: 'Admin authentication required.',
    },
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body.' }, { status: 400 });
  }

  return proxyAiRequest(
    request,
    '/food-pairings',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    {
      requireAuth: true,
      unauthorizedMessage: 'Admin authentication required.',
    },
  );
}
