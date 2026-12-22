
import { NextRequest, NextResponse } from "next/server";

import {
  authSessionSchema,
  signInSchema,
} from "@/lib/auth-schema";

import {
  getApiBaseUrl,
  readJson,
  setSessionCookies,
  upstreamMessage,
} from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const validation = signInSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: validation.error.issues[0]?.message ?? "Invalid login details.",
        },
        { status: 400 },
      );
    }

    const apiResponse = await fetch(`${getApiBaseUrl()}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(validation.data),
      cache: "no-store",
    });

    const payload = await readJson(apiResponse);

    if (!apiResponse.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, "Login failed."),
        },
        { status: apiResponse.status },
      );
    }

    const parsedSession = authSessionSchema.safeParse(payload);

    if (!parsedSession.success) {
      console.error("Invalid authentication response:", parsedSession.error.flatten());

      return NextResponse.json(
        { message: "Invalid authentication response from server." },
        { status: 502 },
      );
    }

    const response = NextResponse.json({
      message: parsedSession.data.message,
      user: parsedSession.data.user,
    });

    setSessionCookies(response, parsedSession.data);

    return response;
  } catch (error) {
    console.error("Login API error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the authentication server." },
      { status: 500 },
    );
  }
}
