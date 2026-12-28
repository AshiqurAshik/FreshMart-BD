import type { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { authSessionSchema, type AuthSession } from '@/lib/auth-schema';

export const ACCESS_COOKIE = 'fst_access_token';
export const REFRESH_COOKIE = 'fst_refresh_token';

export const ACCESS_TOKEN_MAX_AGE = 15 * 60;
export const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60;

export function getApiBaseUrl() {
  const value = process.env.API_BASE_URL?.trim().replace(/\/+$/, '');

  if (!value) {
    throw new Error('API_BASE_URL is not configured.');
  }

  return value;
}

export function cookieOptions(maxAge: number) {
  const cookieSecure = process.env.AUTH_COOKIE_SECURE;

  const secure =
    cookieSecure === 'true'
      ? true
      : cookieSecure === 'false'
        ? false
        : process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: Math.max(0, Math.ceil(maxAge)),
  };
}

export function setSessionCookies(
  response: NextResponse,
  session: AuthSession,
) {
  const accessMaxAge =
    session.expires_in > 0
      ? Math.ceil(session.expires_in)
      : ACCESS_TOKEN_MAX_AGE;

  response.cookies.set(
    ACCESS_COOKIE,
    session.access_token,
    cookieOptions(accessMaxAge),
  );

  response.cookies.set(
    REFRESH_COOKIE,
    session.refresh_token,
    cookieOptions(REFRESH_TOKEN_MAX_AGE),
  );
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, '', cookieOptions(0));
  response.cookies.set(REFRESH_COOKIE, '', cookieOptions(0));
}

export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function upstreamMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== 'object' || !('message' in payload)) {
    return fallback;
  }

  const message = (payload as { message?: unknown }).message;

  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === 'string')
      .join(' ');
  }

  return typeof message === 'string' ? message : fallback;
}

export function refreshTokenMaxAge() {
  return REFRESH_TOKEN_MAX_AGE;
}

export async function refreshAuthSession(
  refreshToken: string,
): Promise<AuthSession | null> {
  try {
    const apiResponse = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: 'no-store',
    });

    if (!apiResponse.ok) {
      return null;
    }

    const payload = await readJson(apiResponse);
    const parsed = authSessionSchema.safeParse(payload);

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export type ServerSessionUser = AuthSession['user'];

async function fetchProfileWithToken(
  accessToken: string,
): Promise<{ status: number; user: ServerSessionUser | null }> {
  const response = await fetch(`${getApiBaseUrl()}/users/me`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    return { status: response.status, user: null };
  }

  const payload = await readJson(response);

  if (!payload || typeof payload !== 'object') {
    return { status: response.status, user: null };
  }

  const raw = payload as Record<string, unknown>;
  const id = typeof raw.id === 'string' ? raw.id : '';
  const name = typeof raw.name === 'string' ? raw.name : '';
  const email = typeof raw.email === 'string' ? raw.email : '';
  const phone =
    typeof raw.phone === 'string' || raw.phone === null ? raw.phone : null;
  const role = typeof raw.role === 'string' ? raw.role : '';
  const account_status =
    typeof raw.account_status === 'string' ? raw.account_status : '';

  if (!id || !email || !role || account_status !== 'active') {
    return { status: 401, user: null };
  }

  return {
    status: response.status,
    user: { id, name, email, phone, role, account_status },
  };
}

/**
 * Verifies the authenticated user on the server using the HTTP-only
 * `fst_access_token` / `fst_refresh_token` cookies against the NestJS backend.
 * Never exposes tokens to client-side JavaScript.
 */
export async function getServerSessionUser(): Promise<ServerSessionUser | null> {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
    const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

    if (accessToken) {
      const result = await fetchProfileWithToken(accessToken);

      if (result.user) {
        return result.user;
      }

      if (result.status !== 401) {
        return null;
      }
    }

    if (!refreshToken) {
      return null;
    }

    const refreshed = await refreshAuthSession(refreshToken);

    if (!refreshed) {
      return null;
    }

    const retried = await fetchProfileWithToken(refreshed.access_token);
    return retried.user;
  } catch {
    return null;
  }
}
