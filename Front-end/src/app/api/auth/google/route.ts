
import { NextRequest, NextResponse } from "next/server";

import {
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Firebase ID token is required." },
        { status: 401 },
      );
    }

    const apiResponse = await fetch(`${getApiBaseUrl()}/auth/google`, {
      method: "POST",
      headers: {
        Authorization: authorization,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const payload = await readJson(apiResponse);

    if (!apiResponse.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, "Google sign-in failed."),
        },
        { status: apiResponse.status },
      );
    }

    return NextResponse.json(payload, {
      status: apiResponse.status,
    });
  } catch (error) {
    console.error("Google login API error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the authentication server." },
      { status: 500 },
    );
  }
}
