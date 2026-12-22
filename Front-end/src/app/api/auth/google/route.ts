
import { NextRequest, NextResponse } from "next/server";

import { authSessionSchema } from "@/lib/auth-schema";

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearSessionCookies,
  cookieOptions,
  getApiBaseUrl,
  readJson,
  setSessionCookies,
  upstreamMessage,
} from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

    if (!refreshToken) {
      const response = NextResponse.json(
        { message: "No refresh token found. Please log in again." },
        { status: 401 },
      );

      clearSessionCookies(response);
      return response;
    }

    const apiResponse = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        refresh_token: refreshToken,
      }),
      cache: "no-store",
    });

    const payload = await readJson(apiResponse);

    if (!apiResponse.ok) {
      const response = NextResponse.json(
        { message: upstreamMessage(payload, "Session expired. Please log in again.") },
        { status: apiResponse.status },
      );

      clearSessionCookies(response);
      return response;
    }

    const parsedSession = authSessionSchema.safeParse(payload);

    if (!parsedSession.success) {
      console.error(
        "Invalid refresh response:",
        parsedSession.error.flatten(),
      );

      const response = NextResponse.json(
        { message: "Invalid refresh response from server." },
        { status: 502 },
      );

      clearSessionCookies(response);
      return response;
    }

    const response = NextResponse.json({
      message: parsedSession.data.message,
      user: parsedSession.data.user,
    });

    setSessionCookies(response, parsedSession.data);

    return response;
  } catch (error) {
    console.error("Refresh API error:", error);

    return NextResponse.json(
      { message: "Unable to refresh your session." },
      { status: 500 },
    );
  }
}
