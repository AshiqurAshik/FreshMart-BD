import { NextRequest } from 'next/server';
import { proxyShoppingLists } from '@/lib/shopping-lists-proxy';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.text();
  return proxyShoppingLists(
    request,
    `/shopping-lists/${encodeURIComponent(id)}/items/bulk`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    },
  );
}
