import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/auth-server';
import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

export async function GET() {
  try {
    const response = await fetch(`${getApiBaseUrl()}/products`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Products API error:', error);

    return NextResponse.json(
      { message: 'Unable to fetch products.' },
      { status: 500 },
    );
  }
}

// POST: Create product (Admin & Super Admin)
export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: 'Invalid request body.' },
      { status: 400 },
    );
  }

  return proxyAuthenticatedUsersRequest(request, '/products', {
    method: 'POST',
    body,
    fallbackError: 'Unable to create product.',
  });
}
