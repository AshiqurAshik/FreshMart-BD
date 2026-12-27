import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, getApiBaseUrl, readJson } from '@/lib/auth-server';

type RouteContext = {
  params: Promise<{ id: string }>;
};

function unauthorized() {
  return NextResponse.json(
    { message: 'Unauthorized. Please log in.' },
    { status: 401 },
  );
}

// GET: Fetch one address
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

    if (!accessToken) return unauthorized();

    const { id } = await context.params;

    const response = await fetch(
      `${getApiBaseUrl()}/addresses/${encodeURIComponent(id)}`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      },
    );

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('GET /api/addresses/[id] error:', error);

    return NextResponse.json(
      { message: 'Failed to fetch address.' },
      { status: 500 },
    );
  }
}

// PATCH: Update an address
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

    if (!accessToken) return unauthorized();

    const { id } = await context.params;
    const body = await request.json();

    const response = await fetch(
      `${getApiBaseUrl()}/addresses/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(body),
        cache: 'no-store',
      },
    );

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('PATCH /api/addresses/[id] error:', error);

    return NextResponse.json(
      { message: 'Failed to update address.' },
      { status: 500 },
    );
  }
}

// DELETE: Delete an address
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

    if (!accessToken) return unauthorized();

    const { id } = await context.params;

    const response = await fetch(
      `${getApiBaseUrl()}/addresses/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      },
    );

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('DELETE /api/addresses/[id] error:', error);

    return NextResponse.json(
      { message: 'Failed to delete address.' },
      { status: 500 },
    );
  }
}
