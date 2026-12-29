import { NextRequest, NextResponse } from 'next/server';
import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Update category (Admin & Super Admin)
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
    `/categories/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body,
      fallbackError: 'Unable to update category.',
    },
  );
}

// DELETE: Delete category (Admin & Super Admin)
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  return proxyAuthenticatedUsersRequest(
    request,
    `/categories/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      fallbackError: 'Unable to delete category.',
    },
  );
}
