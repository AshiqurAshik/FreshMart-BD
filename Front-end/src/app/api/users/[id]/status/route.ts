import { NextRequest, NextResponse } from 'next/server';

import { proxyAuthenticatedUsersRequest } from '@/lib/super-admin-proxy';
import { BAN_REASONS, type BanReason } from '@/lib/super-admin-types';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Change account status (matches backend ChangeStatusDto; never accepts banned_by or banned_at)
export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  if (!id?.trim()) {
    return NextResponse.json(
      { message: 'Invalid user ID.' },
      { status: 400 },
    );
  }

  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { message: 'Invalid request body.' },
      { status: 400 },
    );
  }

  if (!rawBody || typeof rawBody !== 'object') {
    return NextResponse.json(
      { message: 'Invalid request body.' },
      { status: 400 },
    );
  }

  const input = rawBody as Record<string, unknown>;
  const accountStatus = input.account_status;

  if (
    accountStatus !== 'active' &&
    accountStatus !== 'inactive' &&
    accountStatus !== 'banned'
  ) {
    return NextResponse.json(
      { message: 'Account status must be active, inactive, or banned.' },
      { status: 400 },
    );
  }

  const body: {
    account_status: 'active' | 'inactive' | 'banned';
    ban_reason?: BanReason;
    ban_details?: string;
  } = { account_status: accountStatus };

  if (accountStatus === 'banned') {
    const rawReason = input.ban_reason;
    const rawDetails =
      typeof input.ban_details === 'string' ? input.ban_details.trim() : '';

    if (
      typeof rawReason !== 'string' ||
      !BAN_REASONS.includes(rawReason as BanReason)
    ) {
      return NextResponse.json(
        { message: 'Please select a valid ban reason.' },
        { status: 400 },
      );
    }

    if (rawDetails.length > 500) {
      return NextResponse.json(
        { message: 'Additional details cannot exceed 500 characters.' },
        { status: 400 },
      );
    }

    if (rawReason === 'Other' && rawDetails.length === 0) {
      return NextResponse.json(
        { message: 'Additional details are required when Other is selected.' },
        { status: 400 },
      );
    }

    body.ban_reason = rawReason as BanReason;

    if (rawDetails.length > 0) {
      body.ban_details = rawDetails;
    }
  }

  return proxyAuthenticatedUsersRequest(
    request,
    `/users/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body,
      fallbackError: 'Unable to update account status.',
    },
  );
}
