import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from "@/lib/auth-server";

export async function GET(_request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required. Please login again." },
        { status: 401 },
      );
    }

    const response = await fetch(`${getApiBaseUrl()}/orders`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        { message: upstreamMessage(data, "Unable to fetch orders.") },
        { status: response.status },
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Admin Orders GET error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the orders server." },
      { status: 500 },
    );
  }
}