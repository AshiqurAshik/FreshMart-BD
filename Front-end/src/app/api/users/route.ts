import { NextRequest, NextResponse } from 'next/server';

import { getApiBaseUrl, readJson, upstreamMessage } from '@/lib/auth-server';
import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

// GET: Fetch all registered users (Super Admin only, enforced by backend)
export async function GET(request: NextRequest) {
  const includeAddresses = request.nextUrl.searchParams.get('include_addresses');
  const query =
    includeAddresses === 'true' || includeAddresses === '1'
      ? `?include_addresses=${encodeURIComponent(includeAddresses)}`
      : '';

  return proxyAuthenticatedUsersRequest(request, `/users${query}`, {
    method: 'GET',
    fallbackError: 'Unable to fetch users from the server.',
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { firstName, email, phone, password, confirmPassword, address } =
      body;

    // Validate required fields
    if (!firstName?.trim() || !email?.trim() || !phone?.trim() || !password) {
      return NextResponse.json(
        { message: 'Please fill in all required fields.' },
        { status: 400 },
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { message: 'Passwords do not match.' },
        { status: 400 },
      );
    }

    const apiResponse = await fetch(`${getApiBaseUrl()}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        name: firstName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      }),
      cache: 'no-store',
    });

    const payload = await readJson(apiResponse);

    if (!apiResponse.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, 'Registration failed.'),
        },
        { status: apiResponse.status },
      );
    }

    return NextResponse.json(payload, { status: apiResponse.status });
  } catch (error) {
    console.error('Registration API error:', error);

    return NextResponse.json(
      { message: 'Unable to connect to the registration server.' },
      { status: 500 },
    );
  }
}
