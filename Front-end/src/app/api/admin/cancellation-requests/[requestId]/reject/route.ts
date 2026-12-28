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

// PATCH: Reject a cancellation request with a reason (admin & super_admin)
export async function PATCH(request: NextRequest, context: Context) {
  try {
    const { requestId } = await context.params;
    const body = await request.json().catch(() => null);

    if (
      !body ||
      typeof body.rejection_reason !== 'string' ||
      !body.rejection_reason.trim()
    ) {
      return NextResponse.json(
        { message: 'Rejection reason is required.' },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: 'Authentication required. Please login again.' },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${getApiBaseUrl()}/orders/cancellation-requests/${encodeURIComponent(requestId)}/reject`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rejection_reason: body.rejection_reason.trim(),
        }),
        cache: 'no-store',
      },
    );

    const data = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(
            data,
            'Unable to reject cancellation request.',
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error(
      'PATCH /api/admin/cancellation-requests/[requestId]/reject error:',
      error,
    );
    return NextResponse.json(
      { message: 'Unable to reject cancellation request.' },
      { status: 500 },
    );
  }
}
