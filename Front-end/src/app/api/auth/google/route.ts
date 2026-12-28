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

    const apiResponse = await fetch(`${getApiBaseUrl()}/auth/google`, {
      method: 'POST',
      headers: {
        Authorization: authorization,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const payload = await readJson(apiResponse);

    console.log(`[AUTH-DIAG] /api/auth/google called host=${request.headers.get("host")} origin=${request.headers.get("origin")} apiStatus=${apiResponse.status}`);

    if (!apiResponse.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, 'Google sign-in failed.'),
        },
        { status: apiResponse.status },
      );
    }

    const parsedSession = authSessionSchema.safeParse(payload);

    console.log(`[AUTH-DIAG] /api/auth/google sessionValid=${parsedSession.success} hasAccess=${Boolean(parsedSession.success && parsedSession.data.access_token)} hasRefresh=${Boolean(parsedSession.success && parsedSession.data.refresh_token)} role=${parsedSession.success ? parsedSession.data.user.role : "none"}`);

    if (!parsedSession.success) {
      console.error(
        'Invalid Google authentication response:',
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

    console.log(`[AUTH-DIAG] /api/auth/google setCookieCount=${response.headers.getSetCookie().length} cookieNames=${response.headers.getSetCookie().map((c) => c.split("=")[0]).join(",")}`);

    return response;
  } catch (error) {
    console.error('Google login API error:', error);

    return NextResponse.json(
      {
        message: 'Unable to connect to the authentication server.',
      },
      { status: 500 },
    );
  }
}
