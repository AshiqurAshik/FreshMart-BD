import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from "@/lib/auth-server";

type Context = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required. Please login again." },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${getApiBaseUrl()}/orders/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );

    const data = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        { message: upstreamMessage(data, "Unable to update order status.") },
        { status: response.status },
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Admin Order Status PATCH error:", error);

    return NextResponse.json(
      { message: "Unable to update order status." },
      { status: 500 },
    );
  }
}