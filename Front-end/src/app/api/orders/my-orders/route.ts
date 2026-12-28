import { NextRequest, NextResponse } from 'next/server';
import type { AuthSession } from '@/lib/auth-schema';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  getApiBaseUrl,
  readJson,
  refreshAuthSession,
  setSessionCookies,
} from '@/lib/auth-server';

function unauthorized(clearCookies = false) {
  const response = NextResponse.json(
    { message: 'Unauthorized. Please log in.' },
    { status: 401 },
  );
  if (clearCookies) {
    clearSessionCookies(response);
  }
  return response;
}

// GET: Fetch only the authenticated user's own orders from NestJS /orders/my-orders
export async function GET(request: NextRequest) {
  try {
    let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    let refreshedSession: AuthSession | null = null;

    if (!accessToken) {
      if (!refreshToken) return unauthorized();

      refreshedSession = await refreshAuthSession(refreshToken);
      if (!refreshedSession) return unauthorized(true);
      accessToken = refreshedSession.access_token;
    }

    let upstream = await fetch(`${getApiBaseUrl()}/orders/my-orders`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store',
    });

    if (upstream.status === 401 && !refreshedSession && refreshToken) {
      refreshedSession = await refreshAuthSession(refreshToken);
      if (!refreshedSession) return unauthorized(true);

      upstream = await fetch(`${getApiBaseUrl()}/orders/my-orders`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${refreshedSession.access_token}`,
        },
        cache: 'no-store',
      });
    }

    const data = await readJson(upstream);
    const response = NextResponse.json(data, { status: upstream.status });

    if (refreshedSession) {
      setSessionCookies(response, refreshedSession);
    }

    return response;
  } catch (error) {
    console.error('GET /api/orders/my-orders error:', error);
    return NextResponse.json(
      { message: 'Unable to fetch your orders.' },
      { status: 500 },
    );
  }
}
