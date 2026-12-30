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

export async function proxyAiRequest(
  request: NextRequest,
  upstreamPath: string,
  init: RequestInit,
  options: { requireAuth?: boolean; unauthorizedMessage?: string } = {},
): Promise<NextResponse> {
  const {
    requireAuth = false,
    unauthorizedMessage = 'Please log in to continue.',
  } = options;

  try {
    let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    let refreshedSession: AuthSession | null = null;

    if (!accessToken && refreshToken) {
      refreshedSession = await refreshAuthSession(refreshToken);
      if (refreshedSession) {
        accessToken = refreshedSession.access_token;
      } else if (requireAuth) {
        const res = NextResponse.json(
          { message: unauthorizedMessage },
          { status: 401 },
        );
        clearSessionCookies(res);
        return res;
      }
    }

    if (requireAuth && !accessToken) {
      return NextResponse.json(
        { message: unauthorizedMessage },
        { status: 401 },
      );
    }

    const buildHeaders = (token?: string): HeadersInit => ({
      Accept: 'application/json',
      ...(init.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    });

    let upstream = await fetch(`${getApiBaseUrl()}${upstreamPath}`, {
      ...init,
      headers: buildHeaders(accessToken),
      cache: 'no-store',
    });

    if (upstream.status === 401 && !refreshedSession && refreshToken) {
      refreshedSession = await refreshAuthSession(refreshToken);
      if (refreshedSession) {
        upstream = await fetch(`${getApiBaseUrl()}${upstreamPath}`, {
          ...init,
          headers: buildHeaders(refreshedSession.access_token),
          cache: 'no-store',
        });
      } else if (requireAuth) {
        const res = NextResponse.json(
          { message: unauthorizedMessage },
          { status: 401 },
        );
        clearSessionCookies(res);
        return res;
      }
    }

    const data = await readJson(upstream);
    const response = NextResponse.json(data, { status: upstream.status });
    if (refreshedSession) setSessionCookies(response, refreshedSession);
    return response;
  } catch (error) {
    console.error(`AI proxy error (${upstreamPath}):`, error);
    return NextResponse.json(
      { message: 'Unable to reach FreshMart AI service right now.' },
      { status: 500 },
    );
  }
}
