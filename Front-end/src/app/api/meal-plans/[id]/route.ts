import { NextRequest } from 'next/server';
import { proxyMealPlans } from '@/lib/meal-plans-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyMealPlans(request, `/meal-plans/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  return proxyMealPlans(request, `/meal-plans/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyMealPlans(request, `/meal-plans/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
