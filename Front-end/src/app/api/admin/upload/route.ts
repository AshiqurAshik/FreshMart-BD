import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required. Please login again." },
        { status: 401 },
      );
    }

    const incomingFormData = await request.formData();
    const file = incomingFormData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please select an image file to upload." },
        { status: 400 },
      );
    }

    const forwardFormData = new FormData();
    forwardFormData.append("file", file, file.name);

    const response = await fetch(`${getApiBaseUrl()}/uploads/image`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: forwardFormData,
      cache: "no-store",
    });

    const payload = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(
            payload,
            "Unable to upload image. Please try again.",
          ),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, { status: response.status });
  } catch (error) {
    console.error("Admin upload proxy error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the upload server." },
      { status: 500 },
    );
  }
}
