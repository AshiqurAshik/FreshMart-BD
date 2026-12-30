import { NextRequest, NextResponse } from 'next/server';
import { proxyAiRequest } from '@/lib/ai-proxy';

export async function GET(request: NextRequest) {
  return proxyAiRequest(
    request,
    '/ai/preferences',
    { method: 'GET' },
    {
      requireAuth: true,
      unauthorizedMessage: 'Please log in to view your shopping preferences.',
    },
  );
}

export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body.' }, { status: 400 });
  }

  return proxyAiRequest(
    request,
    '/ai/preferences',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    {
      requireAuth: true,
      unauthorizedMessage: 'Please log in to update your shopping preferences.',
    },
  );
}

export async function DELETE(request: NextRequest) {
  return proxyAiRequest(
    request,
    '/ai/preferences',
    { method: 'DELETE' },
    {
      requireAuth: true,
      unauthorizedMessage: 'Please log in to delete your shopping preferences.',
    },
  );
}
