import { NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/auth-server';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const response = await fetch(`${getApiBaseUrl()}/products/${id}`, {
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
    console.error('Product API error:', error);

    return NextResponse.json(
      { message: 'Unable to fetch product.' },
      { status: 500 },
    );
  }
}
