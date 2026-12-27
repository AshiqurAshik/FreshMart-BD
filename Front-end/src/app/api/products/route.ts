import { NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/auth-server';

export async function GET() {
  try {
    const response = await fetch(`${getApiBaseUrl()}/products`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Products API error:', error);

    return NextResponse.json(
      { message: 'Unable to fetch products.' },
      { status: 500 },
    );
  }
}
