import { NextRequest, NextResponse } from 'next/server';

import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Assign or remove VIP membership for a customer (Super Admin only)
export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  if (!id?.trim()) {
    return NextResponse.json(
      { message: 'Invalid customer ID.' },
      { status: 400 },
    );
  }

  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { message: 'Invalid request body.' },
      { status: 400 },
    );
  }

  const isVip =
    rawBody && typeof rawBody === 'object'
      ? (rawBody as { is_vip?: unknown }).is_vip
      : undefined;

  if (typeof isVip !== 'boolean') {
    return NextResponse.json(
      { message: 'is_vip must be a boolean value.' },
      { status: 400 },
    );
  }

  return proxyAuthenticatedUsersRequest(
    request,
    `/users/${encodeURIComponent(id)}/vip`,
    {
      method: 'PATCH',
      body: { is_vip: isVip },
      fallbackError: 'Unable to update VIP membership.',
    },
  );
}
