import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/auth-server';
import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    const response = await fetch(
      `${getApiBaseUrl()}/products/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Product API error:', error);

    return NextResponse.json(
      { message: 'Unable to fetch product.' },
      { status: 500 },
    );
  }
}

// PATCH: Update product or stock (Admin & Super Admin)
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
    `/products/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body,
      fallbackError: 'Unable to update product.',
    },
  );
}

// DELETE: Delete product (Admin & Super Admin)
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  return proxyAuthenticatedUsersRequest(
    request,
    `/products/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      fallbackError: 'Unable to delete product.',
    },
  );
}
