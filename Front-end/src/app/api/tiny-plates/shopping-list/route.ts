import { NextRequest } from 'next/server';
import { proxyTinyPlates } from '@/lib/tiny-plates-proxy';

export async function GET(request: NextRequest) {
  return proxyTinyPlates(request, '/shopping-list');
}
