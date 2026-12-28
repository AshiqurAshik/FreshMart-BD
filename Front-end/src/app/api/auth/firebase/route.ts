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

    let apiBaseUrl: string;
    try {
      apiBaseUrl = getApiBaseUrl();
    } catch {
      return NextResponse.json(
        { message: 'Authentication server URL is not configured.' },
        { status: 500 },
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    let apiResponse: Response;
    try {
      apiResponse = await fetch(`${apiBaseUrl}/auth/firebase`, {
        method: 'POST',
        headers: {
          Authorization: authorization,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payloadToSend),
        cache: 'no-store',
        signal: controller.signal,
      });
    } catch (fetchError) {
      const isTimeout =
        fetchError instanceof Error && fetchError.name === 'AbortError';
      console.error(
        `Firebase auth upstream ${isTimeout ? 'timeout' : 'connection error'}:`,
        fetchError,
      );
      return NextResponse.json(
        {
          message: isTimeout
            ? 'The authentication server took too long to respond. Please try again.'
            : 'Unable to connect to the authentication server. Please ensure the backend server is running and try again.',
        },
        { status: isTimeout ? 504 : 503 },
      );
    } finally {
      clearTimeout(timeoutId);
    }

    const payload = await readJson(apiResponse);

    if (!apiResponse.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, 'Firebase registration failed.'),
        },
        { status: apiResponse.status },
      );
    }

    const parsedSession = authSessionSchema.safeParse(payload);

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

    return response;
  } catch (error) {
    console.error('Firebase authentication API error:', error);

    return NextResponse.json(
      {
        message: 'Unexpected error during authentication. Please try again.',
      },
      { status: 500 },
    );
  }
}
