import { NextRequest, NextResponse } from 'next/server';

import { getApiBaseUrl, readJson, upstreamMessage } from '@/lib/auth-server';

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get('authorization');

    if (!authorization?.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Firebase ID token is required.' },
        { status: 401 },
      );
    }

    const body = await request.json();

    const apiResponse = await fetch(`${getApiBaseUrl()}/auth/firebase`, {
      method: 'POST',
      headers: {
        Authorization: authorization,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        name: body.name,
        phone: body.phone,
      }),
      cache: 'no-store',
    });

    const payload = await readJson(apiResponse);

    if (!apiResponse.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, 'Firebase registration failed.'),
        },
        { status: apiResponse.status },
      );
    }

    return NextResponse.json(payload, {
      status: apiResponse.status,
    });
  } catch (error) {
    console.error('Firebase authentication API error:', error);

    return NextResponse.json(
      { message: 'Unable to connect to the authentication server.' },
      { status: 500 },
    );
  }
}
