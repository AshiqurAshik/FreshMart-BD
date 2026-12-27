import { NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/auth-server';

export async function GET() {
  try {
    const response = await fetch(`${getApiBaseUrl()}/categories`, {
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
    console.error('Categories API error:', error);

    return NextResponse.json(
      { message: 'Unable to fetch categories.' },
      { status: 500 },
    );
  }
}
