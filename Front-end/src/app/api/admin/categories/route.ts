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
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const contentType = request.headers.get("content-type") || "";
    const isMultipart = contentType
      .toLowerCase()
      .includes("multipart/form-data");

    let response: Response;

    if (isMultipart) {
      const formData = await request.formData();
      const nameValue = formData.get("name");
      if (typeof nameValue !== "string" || !nameValue.trim()) {
        return NextResponse.json(
          { message: "Category name is required." },
          { status: 400 },
        );
      }
      formData.set("name", nameValue.trim());

      response = await fetch(`${getApiBaseUrl()}/categories`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: formData,
        cache: "no-store",
      });
    } else {
      const body = await request.json();

      if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
        return NextResponse.json(
          { message: "Category name is required." },
          { status: 400 },
        );
      }

      response = await fetch(`${getApiBaseUrl()}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: body.name.trim(),
          ...(typeof body.description === "string"
            ? { description: body.description.trim() }
            : {}),
        }),
        cache: "no-store",
      });
    }

    const payload = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, "Category creation failed."),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, {
      status: response.status,
    });
  } catch (error) {
    console.error("Admin category POST error:", error);

    return NextResponse.json(
      { message: "Unable to create category." },
      { status: 500 },
    );
  }
}
