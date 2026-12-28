import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from '@/lib/auth-server';

// GET: List cancellation requests (admin & super_admin)
export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: 'Authentication required. Please login again.' },
        { status: 401 },
      );
    }

    const status = request.nextUrl.searchParams.get('status');
    const query =
      status && ['all', 'pending', 'approved', 'rejected'].includes(status)
        ? `?status=${encodeURIComponent(status)}`
        : '';

    const response = await fetch(
      `${getApiBaseUrl()}/orders/cancellation-requests${query}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      },
    );

    const data = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(
            data,
            'Unable to fetch cancellation requests.',
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('GET /api/admin/cancellation-requests error:', error);
    return NextResponse.json(
      { message: 'Unable to connect to the cancellation requests server.' },
      { status: 500 },
    );
  }
}
