import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, getApiBaseUrl } from '@/lib/auth-server';

export async function POST(request: NextRequest) {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Please log in to place your order.' },
        { status: 401 },
      );
    }

    const body = await request.json();

    const response = await fetch(`${getApiBaseUrl()}/orders/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Checkout API error:', error);

    return NextResponse.json(
      { message: 'Unable to process your order.' },
      { status: 500 },
    );
  }
}
