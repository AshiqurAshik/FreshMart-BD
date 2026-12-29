import { NextRequest } from 'next/server';
import { proxyShoppingLists } from '@/lib/shopping-lists-proxy';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxyShoppingLists(
    request,
    `/shopping-lists/${encodeURIComponent(id)}`,
    { method: 'GET' },
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.text();
  return proxyShoppingLists(
    request,
    `/shopping-lists/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
    },
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxyShoppingLists(
    request,
    `/shopping-lists/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
}
