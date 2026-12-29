import { NextRequest } from 'next/server';
import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Cancel order (Admin & Super Admin)
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  return proxyAuthenticatedUsersRequest(
    request,
    `/orders/${encodeURIComponent(id)}/cancel`,
    {
      method: 'PATCH',
      fallbackError: 'Unable to cancel order.',
    },
  );
}
