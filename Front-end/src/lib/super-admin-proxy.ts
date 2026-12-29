import { NextRequest, NextResponse } from 'next/server';

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  getApiBaseUrl,
  readJson,
  refreshAuthSession,
  setSessionCookies,
  upstreamMessage,
} from '@/lib/auth-server';

type ProxyOptions = {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  fallbackError: string;
};

async function callBackend(
  path: string,
  accessToken: string,
  options: ProxyOptions,
) {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  let serializedBody: string | undefined;

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(options.body);
  }

  return fetch(`${getApiBaseUrl()}${path}`, {
    method: options.method,
    headers,
    body: serializedBody,
    cache: 'no-store',
  });
}

/**
 * Proxies authenticated requests to the NestJS backend using HttpOnly JWT cookies.
 * Automatically refreshes an expired access token once if a valid refresh cookie exists.
 */
export async function proxyAuthenticatedUsersRequest(
  request: NextRequest,
  path: string,
  options: ProxyOptions,
): Promise<NextResponse> {
  try {
    let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    let refreshedSession: Awaited<ReturnType<typeof refreshAuthSession>> = null;

    if (!accessToken && refreshToken) {
      refreshedSession = await refreshAuthSession(refreshToken);
      accessToken = refreshedSession?.access_token;
    }

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Unauthorized. Please log in.' },
        { status: 401 },
      );
    }

    let apiResponse = await callBackend(path, accessToken, options);

    if (apiResponse.status === 401 && refreshToken && !refreshedSession) {
      refreshedSession = await refreshAuthSession(refreshToken);

      if (refreshedSession) {
        apiResponse = await callBackend(
          path,
          refreshedSession.access_token,
          options,
        );
      }
    }

    const payload = await readJson(apiResponse);

    const responseBody =
      payload && typeof payload === 'object'
        ? payload
        : {
            message: apiResponse.ok
              ? 'Request completed successfully.'
              : upstreamMessage(payload, options.fallbackError),
          };

    const response = NextResponse.json(responseBody, {
      status: apiResponse.status,
    });

    if (refreshedSession) {
      setSessionCookies(response, refreshedSession);
    }

    return response;
  } catch (error) {
    console.error(`Proxy ${options.method} ${path} error:`, error);

    return NextResponse.json(
      { message: options.fallbackError },
      { status: 500 },
    );
  }
}
