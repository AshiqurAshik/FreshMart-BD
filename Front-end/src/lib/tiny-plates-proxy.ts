import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl, readJson } from '@/lib/auth-server';

export async function proxyTinyPlates(
  request: NextRequest,
  upstreamPath: string,
) {
  try {
    const queryString = request.nextUrl.searchParams.toString();
    const url = `${getApiBaseUrl()}/tiny-plates${upstreamPath}${queryString ? `?${queryString}` : ''}`;

    const upstream = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    const data = await readJson(upstream);
    return NextResponse.json(data, { status: upstream.status });
  } catch (error) {
    console.error(`Tiny Plates proxy error (${upstreamPath}):`, error);
    return NextResponse.json(
      { message: 'Unable to reach recipe service.' },
      { status: 500 },
    );
  }
}
