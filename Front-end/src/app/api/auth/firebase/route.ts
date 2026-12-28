import { NextRequest, NextResponse } from 'next/server';

import { authSessionSchema } from '@/lib/auth-schema';

import {
  getApiBaseUrl,
  readJson,
  setSessionCookies,
  upstreamMessage,
} from '@/lib/auth-server';

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get('authorization');

    if (!authorization?.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Firebase ID token is required.' },
        { status: 401 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      name?: unknown;
      phone?: unknown;
    };

    const payloadToSend: { name?: string; phone?: string } = {};
    if (typeof body.name === 'string' && body.name.trim()) {
      payloadToSend.name = body.name.trim();
    }
    if (typeof body.phone === 'string' && body.phone.trim()) {
      payloadToSend.phone = body.phone.trim();
    }

    const apiResponse = await fetch(`${getApiBaseUrl()}/auth/firebase`, {
      method: 'POST',
      headers: {
        Authorization: authorization,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payloadToSend),
      cache: 'no-store',
    });

    const payload = await readJson(apiResponse);

    console.log(`[AUTH-DIAG] /api/auth/firebase called host=${request.headers.get("host")} origin=${request.headers.get("origin")} apiStatus=${apiResponse.status}`);

    if (!apiResponse.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, 'Firebase registration failed.'),
        },
        { status: apiResponse.status },
      );
    }

    const parsedSession = authSessionSchema.safeParse(payload);

    console.log(`[AUTH-DIAG] /api/auth/firebase sessionValid=${parsedSession.success} hasAccess=${Boolean(parsedSession.success && parsedSession.data.access_token)} hasRefresh=${Boolean(parsedSession.success && parsedSession.data.refresh_token)} role=${parsedSession.success ? parsedSession.data.user.role : "none"}`);

    if (!parsedSession.success) {
      console.error(
        'Invalid Firebase authentication response:',
        parsedSession.error.flatten(),
      );

      return NextResponse.json(
        {
          message: 'Invalid authentication response from server.',
        },
        { status: 502 },
      );
    }

    const response = NextResponse.json({
      message: parsedSession.data.message,
      user: parsedSession.data.user,
    });

    setSessionCookies(response, parsedSession.data);

    console.log(`[AUTH-DIAG] /api/auth/firebase setCookieCount=${response.headers.getSetCookie().length} cookieNames=${response.headers.getSetCookie().map((c) => c.split("=")[0]).join(",")}`);

    return response;
  } catch (error) {
    console.error('Firebase authentication API error:', error);

    return NextResponse.json(
      {
        message: 'Unable to connect to the authentication server.',
      },
      { status: 500 },
    );
  }
}
