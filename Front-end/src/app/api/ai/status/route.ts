import { NextRequest } from 'next/server';
import { proxyAiRequest } from '@/lib/ai-proxy';

export async function GET(request: NextRequest) {
  return proxyAiRequest(request, '/ai/status', { method: 'GET' });
}
