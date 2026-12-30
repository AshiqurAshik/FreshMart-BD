import { NextRequest, NextResponse } from 'next/server';
import { proxyAiRequest } from '@/lib/ai-proxy';

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body.' }, { status: 400 });
  }

  return proxyAiRequest(
    request,
    `/food-pairings/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    {
      requireAuth: true,
      unauthorizedMessage: 'Admin authentication required.',
    },
  );
}

export async function DELETE(request: NextRequest, context: Context) {
  const { id } = await context.params;
  return proxyAiRequest(
    request,
    `/food-pairings/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    {
      requireAuth: true,
      unauthorizedMessage: 'Admin authentication required.',
    },
  );
}
