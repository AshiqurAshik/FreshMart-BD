import { NextRequest } from 'next/server';
import { proxyTinyPlates } from '@/lib/tiny-plates-proxy';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxyTinyPlates(request, `/recipes/${encodeURIComponent(id)}`);
}
