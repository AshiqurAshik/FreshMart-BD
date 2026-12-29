import { NextRequest, NextResponse } from 'next/server';

import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Change user role (matches backend ChangeRoleDto: { role })
export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  if (!id?.trim()) {
    return NextResponse.json(
      { message: 'Invalid user ID.' },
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

  const role =
    rawBody && typeof rawBody === 'object'
      ? (rawBody as { role?: unknown }).role
      : undefined;

  if (role !== 'customer' && role !== 'admin') {
    return NextResponse.json(
      { message: 'Role must be customer or admin.' },
      { status: 400 },
    );
  }

  return proxyAuthenticatedUsersRequest(
    request,
    `/users/${encodeURIComponent(id)}/role`,
    {
      method: 'PATCH',
      body: { role },
      fallbackError: 'Unable to update user role.',
    },
  );
}
