import { NextRequest, NextResponse } from 'next/server';

import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Update user profile fields allowed by UpdateUserDto (name, email, phone)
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

  if (!rawBody || typeof rawBody !== 'object') {
    return NextResponse.json(
      { message: 'Invalid request body.' },
      { status: 400 },
    );
  }

  const input = rawBody as Record<string, unknown>;
  const payload: {
    name?: string;
    email?: string;
    phone?: string;
  } = {};

  if (typeof input.name === 'string') {
    payload.name = input.name.trim();
  }

  if (typeof input.email === 'string') {
    payload.email = input.email.trim();
  }

  if (typeof input.phone === 'string' && input.phone.trim() !== '') {
    payload.phone = input.phone.trim();
  }

  return proxyAuthenticatedUsersRequest(
    request,
    `/users/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: payload,
      fallbackError: 'Unable to update user information.',
    },
  );
}

// DELETE: Delete or deactivate user (backend checks real PostgreSQL order history)
export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  if (!id?.trim()) {
    return NextResponse.json(
      { message: 'Invalid user ID.' },
      { status: 400 },
    );
  }

  return proxyAuthenticatedUsersRequest(
    request,
    `/users/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      fallbackError: 'Unable to delete user.',
    },
  );
}
