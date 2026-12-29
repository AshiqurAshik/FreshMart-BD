import { NextRequest, NextResponse } from 'next/server';

import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

const ALLOWED_PERIODS = new Set(['7days', '30days', '6months', '12months']);

// GET: Fetch aggregated Super Admin dashboard analytics (Super Admin only)
export async function GET(request: NextRequest) {
  const periodParam = request.nextUrl.searchParams.get('period')?.trim() || '7days';

  if (!ALLOWED_PERIODS.has(periodParam)) {
    return NextResponse.json(
      { message: 'Invalid analytics period.' },
      { status: 400 },
    );
  }

  return proxyAuthenticatedUsersRequest(
    request,
    `/super-admin/dashboard?period=${encodeURIComponent(periodParam)}`,
    {
      method: 'GET',
      fallbackError: 'Unable to load dashboard analytics from the server.',
    },
  );
}
