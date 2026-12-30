import { NextRequest, NextResponse } from 'next/server';
import { proxyAiRequest } from '@/lib/ai-proxy';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body.' }, { status: 400 });
  }

  return proxyAiRequest(
    request,
    '/ai/cart/confirm',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    {
      requireAuth: true,
      unauthorizedMessage: 'Please log in to add items to your account cart.',
    },
  );
}
