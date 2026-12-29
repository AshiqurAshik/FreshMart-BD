<<<<<<< HEAD
import { NextRequest, NextResponse } from "next/server";
=======
﻿import { NextRequest, NextResponse } from "next/server";
>>>>>>> origin/test
import { cookies } from "next/headers";
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from "@/lib/auth-server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;
    const { id } = await context.params;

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

    const response = isMultipart
      ? await fetch(`${getApiBaseUrl()}/products/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: await request.formData(),
          cache: "no-store",
        })
      : await fetch(`${getApiBaseUrl()}/products/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(await request.json()),
          cache: "no-store",
        });

    const payload = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        { message: upstreamMessage(payload, "Product update failed.") },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, { status: response.status });
  } catch (error) {
    console.error("Admin product PATCH error:", error);

    return NextResponse.json(
      { message: "Unable to update product." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;
    const { id } = await context.params;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${getApiBaseUrl()}/products/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const payload = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        { message: upstreamMessage(payload, "Product deletion failed.") },
        { status: response.status },
      );
    }

    return NextResponse.json(payload ?? { message: "Product deleted." });
  } catch (error) {
    console.error("Admin product DELETE error:", error);

    return NextResponse.json(
      { message: "Unable to delete product." },
      { status: 500 },
    );
  }
}
