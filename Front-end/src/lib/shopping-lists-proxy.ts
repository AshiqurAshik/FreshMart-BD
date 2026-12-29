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
    { message: 'Please log in to manage shopping lists.' },
    { status: 401 },
  );
  if (clearCookies) clearSessionCookies(response);
  return response;
}

export async function proxyShoppingLists(
  request: NextRequest,
  upstreamPath: string,
  init: RequestInit,
): Promise<NextResponse> {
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

    let upstream = await fetch(`${getApiBaseUrl()}${upstreamPath}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.headers || {}),
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store',
    });

    if (upstream.status === 401 && !refreshedSession && refreshToken) {
      refreshedSession = await refreshAuthSession(refreshToken);
      if (!refreshedSession) return unauthorized(true);

      upstream = await fetch(`${getApiBaseUrl()}${upstreamPath}`, {
        ...init,
        headers: {
          Accept: 'application/json',
          ...(init.headers || {}),
          Authorization: `Bearer ${refreshedSession.access_token}`,
        },
        cache: 'no-store',
      });
    }

    const data = await readJson(upstream);
    const response = NextResponse.json(data, { status: upstream.status });
    if (refreshedSession) setSessionCookies(response, refreshedSession);
    return response;
  } catch (error) {
    console.error(`Shopping lists proxy error (${upstreamPath}):`, error);
    return NextResponse.json(
      { message: 'Unable to connect to the shopping lists service.' },
      { status: 500 },
    );
  }
}
