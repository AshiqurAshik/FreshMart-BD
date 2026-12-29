import { NextRequest } from 'next/server';
import { proxyShoppingLists } from '@/lib/shopping-lists-proxy';

export async function GET(request: NextRequest) {
  return proxyShoppingLists(request, '/shopping-lists', { method: 'GET' });
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  return proxyShoppingLists(request, '/shopping-lists', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
}
