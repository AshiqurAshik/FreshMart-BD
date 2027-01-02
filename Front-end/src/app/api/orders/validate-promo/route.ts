import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, getApiBaseUrl } from '@/lib/auth-server';

export async function POST(request: NextRequest) {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const body = await request.json();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const response = await fetch(`${getApiBaseUrl()}/orders/validate-promo`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await response.json().catch(() => ({
      message: 'Unable to validate promo code.',
    }));

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Promo validation API error:', error);
    return NextResponse.json(
      { message: 'Unable to validate promo code right now.' },
      { status: 500 },
    );
  }
}
