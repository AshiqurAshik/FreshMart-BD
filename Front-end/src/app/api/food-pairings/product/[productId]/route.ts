import { NextRequest } from 'next/server';
import { proxyAiRequest } from '@/lib/ai-proxy';

type Context = { params: Promise<{ productId: string }> };

export async function GET(request: NextRequest, context: Context) {
  const { productId } = await context.params;
  const limit = request.nextUrl.searchParams.get('limit') || '6';
  return proxyAiRequest(
    request,
    `/food-pairings/product/${encodeURIComponent(productId)}?limit=${encodeURIComponent(limit)}`,
    { method: 'GET' },
  );
}
