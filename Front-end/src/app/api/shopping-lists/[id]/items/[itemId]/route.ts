import { NextRequest } from 'next/server';
import { proxyShoppingLists } from '@/lib/shopping-lists-proxy';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; itemId: string }> },
) {
  const { id, itemId } = await context.params;
  const body = await request.text();
  return proxyShoppingLists(
    request,
    `/shopping-lists/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
    },
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; itemId: string }> },
) {
  const { id, itemId } = await context.params;
  return proxyShoppingLists(
    request,
    `/shopping-lists/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
    { method: 'DELETE' },
  );
}
