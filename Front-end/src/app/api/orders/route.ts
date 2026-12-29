import { NextRequest } from 'next/server';
import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

// GET: Fetch all orders (Admin & Super Admin)
export async function GET(request: NextRequest) {
  return proxyAuthenticatedUsersRequest(request, '/orders', {
    method: 'GET',
    fallbackError: 'Unable to fetch orders.',
  });
}
