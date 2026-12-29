import { NextRequest, NextResponse } from 'next/server';
import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Update order & payment status (Admin & Super Admin)
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: 'Invalid request body.' },
      { status: 400 },
    );
  }

  return proxyAuthenticatedUsersRequest(
    request,
    `/orders/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body,
      fallbackError: 'Unable to update order status.',
    },
  );
}
