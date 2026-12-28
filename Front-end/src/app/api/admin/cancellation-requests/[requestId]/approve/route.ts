import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from '@/lib/auth-server';

type Context = {
  params: Promise<{ requestId: string }>;
};

// PATCH: Approve a cancellation request (admin & super_admin)
export async function PATCH(_request: NextRequest, context: Context) {
  try {
    const { requestId } = await context.params;
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: 'Authentication required. Please login again.' },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${getApiBaseUrl()}/orders/cancellation-requests/${encodeURIComponent(requestId)}/approve`,
      {
        method: 'PATCH',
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
            'Unable to approve cancellation request.',
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error(
      'PATCH /api/admin/cancellation-requests/[requestId]/approve error:',
      error,
    );
    return NextResponse.json(
      { message: 'Unable to approve cancellation request.' },
      { status: 500 },
    );
  }
}
