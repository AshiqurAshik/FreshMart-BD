import { NextRequest, NextResponse } from "next/server";
import type { AuthSession } from "@/lib/auth-schema";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  getApiBaseUrl,
  readJson,
  refreshAuthSession,
  setSessionCookies,
} from "@/lib/auth-server";

function unauthorized(message: string, clearCookies = false) {
  const response = NextResponse.json({ message }, { status: 401 });
  if (clearCookies) {
    clearSessionCookies(response);
  }
  return response;
}

async function fetchCartWithAuth(
  request: NextRequest,
  endpoint: string,
  init: RequestInit,
  unauthorizedMessage: string,
): Promise<NextResponse> {
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let refreshedSession: AuthSession | null = null;

  // Access token expired/missing but refresh token still exists: refresh first.
  if (!accessToken) {
    if (!refreshToken) {
      return unauthorized(unauthorizedMessage);
    }

    refreshedSession = await refreshAuthSession(refreshToken);

    if (!refreshedSession) {
      return unauthorized(unauthorizedMessage, true);
    }

    accessToken = refreshedSession.access_token;
  }

  let upstream = await fetch(endpoint, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.headers || {}),
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  // If the access token was rejected as expired/invalid, try refreshing once.
  if (upstream.status === 401 && !refreshedSession && refreshToken) {
    refreshedSession = await refreshAuthSession(refreshToken);

    if (refreshedSession) {
      upstream = await fetch(endpoint, {
        ...init,
        headers: {
          Accept: "application/json",
          ...(init.headers || {}),
          Authorization: `Bearer ${refreshedSession.access_token}`,
        },
        cache: "no-store",
      });
    } else {
      return unauthorized(unauthorizedMessage, true);
    }
  }

  const data = await readJson(upstream);
  const response = NextResponse.json(data, { status: upstream.status });

  if (refreshedSession) {
    setSessionCookies(response, refreshedSession);
  }

  return response;
}

// GET: Fetch logged-in user's cart
export async function GET(request: NextRequest) {
  try {
    return await fetchCartWithAuth(
      request,
      `${getApiBaseUrl()}/carts`,
      { method: "GET" },
      "Please log in to view your cart.",
    );
  } catch (error) {
    console.error("Get cart API error:", error);

    return NextResponse.json(
      { message: "Unable to fetch your cart." },
      { status: 500 },
    );
  }
}

// POST: Add product to logged-in user's cart
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    return await fetchCartWithAuth(
      request,
      `${getApiBaseUrl()}/carts`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: body.product_id,
          quantity: body.quantity ?? 1,
        }),
      },
      "Please log in to add products to your cart.",
    );
  } catch (error) {
    console.error("Add to cart API error:", error);

    return NextResponse.json(
      { message: "Unable to add product to cart." },
      { status: 500 },
    );
  }
}

// PATCH: Update cart item quantity
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, quantity } = body;

    if (!id || !Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json(
        { message: "A valid item ID and quantity are required." },
        { status: 400 },
      );
    }

    return await fetchCartWithAuth(
      request,
      `${getApiBaseUrl()}/carts/${encodeURIComponent(String(id))}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      },
      "Please log in to update your cart.",
    );
  } catch (error) {
    console.error("Update cart API error:", error);

    return NextResponse.json(
      { message: "Unable to update cart item." },
      { status: 500 },
    );
  }
}

// DELETE: Remove one item using ?id=... or clear the entire cart
export async function DELETE(request: NextRequest) {
  try {
    const itemId = request.nextUrl.searchParams.get("id");

    const endpoint = itemId
      ? `${getApiBaseUrl()}/carts/item/${encodeURIComponent(itemId)}`
      : `${getApiBaseUrl()}/carts`;

    return await fetchCartWithAuth(
      request,
      endpoint,
      { method: "DELETE" },
      "Please log in to modify your cart.",
    );
  } catch (error) {
    console.error("Delete cart API error:", error);

    return NextResponse.json(
      { message: "Unable to modify your cart." },
      { status: 500 },
    );
  }
}
