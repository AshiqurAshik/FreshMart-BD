import { NextRequest, NextResponse } from 'next/server';
import { proxyAiRequest } from '@/lib/ai-proxy';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body.' }, { status: 400 });
  }

  return proxyAiRequest(request, '/ai/budget/recalculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
