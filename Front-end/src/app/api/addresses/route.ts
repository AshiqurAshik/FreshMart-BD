
import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
} from "@/lib/auth-server";

function unauthorized() {
  return NextResponse.json(
    { message: "Unauthorized. Please log in." },
    { status: 401 },
  );
}

// GET: Fetch logged-in user's addresses
export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

    if (!accessToken) return unauthorized();

    const response = await fetch(`${getApiBaseUrl()}/addresses`, {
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
    console.error("GET /api/addresses error:", error);

    return NextResponse.json(
      { message: "Failed to fetch addresses." },
      { status: 500 },
    );
  }
}

// POST: Create a new address
export async function POST(request: NextRequest) {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

    if (!accessToken) return unauthorized();

    const body = await request.json();

    const response = await fetch(`${getApiBaseUrl()}/addresses`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await readJson(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("POST /api/addresses error:", error);

    return NextResponse.json(
      { message: "Failed to create address." },
      { status: 500 },
    );
  }
}
