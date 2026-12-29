import { NextRequest } from 'next/server';
import { proxyMealPlans } from '@/lib/meal-plans-proxy';

export async function GET(request: NextRequest) {
  return proxyMealPlans(request, '/meal-plans', { method: 'GET' });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  return proxyMealPlans(request, '/meal-plans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
}
