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
  if (clearCookies) clearSessionCookies(response);
  return response;
}

async function resolveAuthToken(request: NextRequest): Promise<{
  accessToken: string | null;
  refreshedSession: AuthSession | null;
  shouldClear: boolean;
}> {
  const existingAccess = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (existingAccess) {
    return {
      accessToken: existingAccess,
      refreshedSession: null,
      shouldClear: false,
    };
  }

  if (!refreshToken) {
    return { accessToken: null, refreshedSession: null, shouldClear: false };
  }

  const refreshed = await refreshAuthSession(refreshToken);
  if (!refreshed) {
    return { accessToken: null, refreshedSession: null, shouldClear: true };
  }

  return {
    accessToken: refreshed.access_token,
    refreshedSession: refreshed,
    shouldClear: false,
  };
}

// GET: Fetch the authenticated user's real PostgreSQL profile
export async function GET(request: NextRequest) {
  try {
    const authState = await resolveAuthToken(request);
    if (!authState.accessToken) return unauthorized(authState.shouldClear);

    let refreshedSession = authState.refreshedSession;
    let upstream = await fetch(`${getApiBaseUrl()}/users/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${authState.accessToken}`,
      },
      cache: 'no-store',
    });

    if (upstream.status === 401 && !refreshedSession) {
      const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
      if (!refreshToken) return unauthorized(true);
      refreshedSession = await refreshAuthSession(refreshToken);
      if (!refreshedSession) return unauthorized(true);

      upstream = await fetch(`${getApiBaseUrl()}/users/me`, {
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
    if (refreshedSession) setSessionCookies(response, refreshedSession);
    return response;
  } catch (error) {
    console.error('GET /api/users/me error:', error);
    return NextResponse.json(
      { message: 'Unable to fetch your profile.' },
      { status: 500 },
    );
  }
}

// PATCH: Update only the authenticated user's own PostgreSQL profile (never trusts client user ID)
export async function PATCH(request: NextRequest) {
  try {
    const authState = await resolveAuthToken(request);
    if (!authState.accessToken) return unauthorized(authState.shouldClear);

    let accessToken = authState.accessToken;
    let refreshedSession = authState.refreshedSession;

    let meResponse = await fetch(`${getApiBaseUrl()}/users/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store',
    });

    if (meResponse.status === 401 && !refreshedSession) {
      const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
      if (!refreshToken) return unauthorized(true);
      refreshedSession = await refreshAuthSession(refreshToken);
      if (!refreshedSession) return unauthorized(true);

      accessToken = refreshedSession.access_token;
      meResponse = await fetch(`${getApiBaseUrl()}/users/me`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      });
    }

    if (!meResponse.ok) {
      const errData = await readJson(meResponse);
      const response = NextResponse.json(errData, { status: meResponse.status });
      if (refreshedSession) setSessionCookies(response, refreshedSession);
      return response;
    }

    const me = (await readJson(meResponse)) as { id?: string } | null;
    if (!me?.id) {
      return NextResponse.json(
        { message: 'Unable to resolve authenticated user profile.' },
        { status: 500 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      email?: string;
      phone?: string;
    };

    const allowedPayload: Record<string, string> = {};
    if (typeof body.name === 'string' && body.name.trim()) {
      allowedPayload.name = body.name.trim();
    }
    if (typeof body.email === 'string' && body.email.trim()) {
      allowedPayload.email = body.email.trim().toLowerCase();
    }
    if (typeof body.phone === 'string' && body.phone.trim()) {
      allowedPayload.phone = body.phone.trim();
    }

    if (Object.keys(allowedPayload).length === 0) {
      return NextResponse.json(
        { message: 'No valid profile fields provided.' },
        { status: 400 },
      );
    }

    const upstream = await fetch(
      `${getApiBaseUrl()}/users/${encodeURIComponent(me.id)}`,
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(allowedPayload),
        cache: 'no-store',
      },
    );

    const data = await readJson(upstream);
    const response = NextResponse.json(data, { status: upstream.status });
    if (refreshedSession) setSessionCookies(response, refreshedSession);
    return response;
  } catch (error) {
    console.error('PATCH /api/users/me error:', error);
    return NextResponse.json(
      { message: 'Unable to update your profile.' },
      { status: 500 },
    );
  }
}
