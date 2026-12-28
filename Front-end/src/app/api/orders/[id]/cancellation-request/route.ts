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
  upstreamMessage,
} from '@/lib/auth-server';

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

async function proxyWithRefresh(
  request: NextRequest,
  url: string,
  init: RequestInit,
) {
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let refreshedSession: AuthSession | null = null;

  if (!accessToken) {
    if (!refreshToken) return unauthorized();

    refreshedSession = await refreshAuthSession(refreshToken);
    if (!refreshedSession) return unauthorized(true);
    accessToken = refreshedSession.access_token;
  }

  let upstream = await fetch(url, {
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

    upstream = await fetch(url, {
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
  const response = upstream.ok
    ? NextResponse.json(data, { status: upstream.status })
    : NextResponse.json(
        {
          message: upstreamMessage(
            data,
            'Unable to process cancellation request.',
          ),
        },
        { status: upstream.status },
      );

  if (refreshedSession) {
    setSessionCookies(response, refreshedSession);
  }

  return response;
}

// GET: Fetch cancellation request status for an order
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    return await proxyWithRefresh(
      request,
      `${getApiBaseUrl()}/orders/${encodeURIComponent(id)}/cancellation-request`,
      { method: 'GET' },
    );
  } catch (error) {
    console.error('GET /api/orders/[id]/cancellation-request error:', error);
    return NextResponse.json(
      { message: 'Unable to fetch cancellation request status.' },
      { status: 500 },
    );
  }
}

// POST: Submit a cancellation request for an order
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    if (!body || typeof body.reason !== 'string' || !body.reason.trim()) {
      return NextResponse.json(
        { message: 'Cancellation reason is required.' },
        { status: 400 },
      );
    }

    return await proxyWithRefresh(
      request,
      `${getApiBaseUrl()}/orders/${encodeURIComponent(id)}/cancellation-request`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: body.reason.trim() }),
      },
    );
  } catch (error) {
    console.error('POST /api/orders/[id]/cancellation-request error:', error);
    return NextResponse.json(
      { message: 'Unable to submit cancellation request.' },
      { status: 500 },
    );
  }
}
