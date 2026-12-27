
import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, getApiBaseUrl, readJson } from "@/lib/auth-server";

function getAccessToken(request: NextRequest) {
  return request.cookies.get(ACCESS_COOKIE)?.value;
}

function unauthorized(message: string) {
  return NextResponse.json({ message }, { status: 401 });
}

// GET: Fetch logged-in user's cart
export async function GET(request: NextRequest) {
  try {
    const accessToken = getAccessToken(request);

    if (!accessToken) {
      return unauthorized("Please log in to view your cart.");
    }

    const response = await fetch(`${getApiBaseUrl()}/carts`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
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
    const accessToken = getAccessToken(request);

    if (!accessToken) {
      return unauthorized("Please log in to add products to your cart.");
    }

    const body = await request.json();

    const response = await fetch(`${getApiBaseUrl()}/carts`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        product_id: body.product_id,
        quantity: body.quantity ?? 1,
      }),
      cache: "no-store",
    });

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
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
    const accessToken = getAccessToken(request);

    if (!accessToken) {
      return unauthorized("Please log in to update your cart.");
    }

    const body = await request.json();
    const { id, quantity } = body;

    if (!id || !Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json(
        { message: "A valid item ID and quantity are required." },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${getApiBaseUrl()}/carts/${encodeURIComponent(String(id))}`,
      {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ quantity }),
        cache: "no-store",
      },
    );

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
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
    const accessToken = getAccessToken(request);

    if (!accessToken) {
      return unauthorized("Please log in to modify your cart.");
    }

    const itemId = request.nextUrl.searchParams.get("id");

    const endpoint = itemId
      ? `${getApiBaseUrl()}/carts/item/${encodeURIComponent(itemId)}`
      : `${getApiBaseUrl()}/carts`;

    const response = await fetch(endpoint, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Delete cart API error:", error);

    return NextResponse.json(
      { message: "Unable to modify your cart." },
      { status: 500 },
    );
  }
}
