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
    return {
      accessToken: null,
      refreshedSession: null,
      shouldClear: false,
    };
  }

  const refreshed = await refreshAuthSession(refreshToken);

  if (!refreshed) {
    return {
      accessToken: null,
      refreshedSession: null,
      shouldClear: true,
    };
  }

  return {
    accessToken: refreshed.access_token,
    refreshedSession: refreshed,
    shouldClear: false,
  };
}

async function fetchWithAuth(
  request: NextRequest,
  path: string,
  options: RequestInit,
  authState: {
    accessToken: string;
    refreshedSession: AuthSession | null;
  },
) {
  let accessToken = authState.accessToken;
  let refreshedSession = authState.refreshedSession;

  let upstream = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });

  if (upstream.status === 401 && !refreshedSession) {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

    if (!refreshToken) {
      return {
        upstream: null,
        refreshedSession: null,
        unauthorized: true,
      };
    }

    refreshedSession = await refreshAuthSession(refreshToken);

    if (!refreshedSession) {
      return {
        upstream: null,
        refreshedSession: null,
        unauthorized: true,
      };
    }

    accessToken = refreshedSession.access_token;

    upstream = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store',
    });
  }

  return {
    upstream,
    refreshedSession,
    unauthorized: false,
  };
}

// GET: Fetch authenticated user's PostgreSQL profile
export async function GET(request: NextRequest) {
  try {
    const authState = await resolveAuthToken(request);

    if (!authState.accessToken) {
      return unauthorized(authState.shouldClear);
    }

    const includeAddresses =
      request.nextUrl.searchParams.get('include_addresses');

    const query =
      includeAddresses === 'true' || includeAddresses === '1'
        ? `?include_addresses=${encodeURIComponent(includeAddresses)}`
        : '';

    const result = await fetchWithAuth(
      request,
      `/users/me${query}`,
      { method: 'GET' },
      authState as {
        accessToken: string;
        refreshedSession: AuthSession | null;
      },
    );

    if (result.unauthorized || !result.upstream) {
      return unauthorized(true);
    }

    const data = await readJson(result.upstream);

    const response = NextResponse.json(data, {
      status: result.upstream.status,
    });

    if (result.refreshedSession) {
      setSessionCookies(response, result.refreshedSession);
    }

    return response;
  } catch (error) {
    console.error('GET /api/users/me error:', error);

    return NextResponse.json(
      { message: 'Unable to fetch your profile.' },
      { status: 500 },
    );
  }
}

// PATCH: Update authenticated user's own PostgreSQL profile
export async function PATCH(request: NextRequest) {
  try {
    const authState = await resolveAuthToken(request);

    if (!authState.accessToken) {
      return unauthorized(authState.shouldClear);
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

    const result = await fetchWithAuth(
      request,
      '/users/me',
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(allowedPayload),
      },
      authState as {
        accessToken: string;
        refreshedSession: AuthSession | null;
      },
    );

    if (result.unauthorized || !result.upstream) {
      return unauthorized(true);
    }

    const data = await readJson(result.upstream);

    const response = NextResponse.json(data, {
      status: result.upstream.status,
    });

    if (result.refreshedSession) {
      setSessionCookies(response, result.refreshedSession);
    }

    return response;
  } catch (error) {
    console.error('PATCH /api/users/me error:', error);

    return NextResponse.json(
      { message: 'Unable to update your profile.' },
      { status: 500 },
    );
  }
}
