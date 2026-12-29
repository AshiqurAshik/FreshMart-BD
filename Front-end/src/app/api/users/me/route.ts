import { NextRequest } from 'next/server';

import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

// GET: Fetch currently authenticated user's profile
export async function GET(request: NextRequest) {
  const includeAddresses = request.nextUrl.searchParams.get('include_addresses');
  const query =
    includeAddresses === 'true' || includeAddresses === '1'
      ? `?include_addresses=${encodeURIComponent(includeAddresses)}`
      : '';

  return proxyAuthenticatedUsersRequest(request, `/users/me${query}`, {
    method: 'GET',
    fallbackError: 'Unable to fetch your account profile.',
  });
}
