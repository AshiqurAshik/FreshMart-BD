import { NextRequest, NextResponse } from 'next/server';

import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

// GET: Fetch registered customers with real order stats for VIP management (Super Admin only)
export async function GET(request: NextRequest) {
  return proxyAuthenticatedUsersRequest(request, '/users/vip-customers', {
    method: 'GET',
    fallbackError: 'Unable to load VIP customers from the server.',
  });
}

// POST: Create a new VIP Customer account (Super Admin only)
export async function POST(request: NextRequest) {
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
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!name || !email || !phone || !password) {
    return NextResponse.json(
      { message: 'Please fill in all required fields.' },
      { status: 400 },
    );
  }

  return proxyAuthenticatedUsersRequest(request, '/users/vip-customers', {
    method: 'POST',
    body: {
      name,
      email,
      phone,
      password,
    },
    fallbackError: 'Unable to create VIP Customer account.',
  });
}
