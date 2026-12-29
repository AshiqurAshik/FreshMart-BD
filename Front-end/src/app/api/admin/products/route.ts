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

// GET ALL PRODUCTS
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required. Please login again." },
        { status: 401 },
      );
    }

    const response = await fetch(`${getApiBaseUrl()}/products`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const payload = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        {
          message: upstreamMessage(payload, "Unable to fetch products."),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, {
      status: response.status,
    });
  } catch (error) {
    console.error("Admin products GET error:", error);

    return NextResponse.json(
      { message: "Unable to load products." },
      { status: 500 },
    );
  }
}

// CREATE PRODUCT (supports JSON and multipart/form-data with image files)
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

    const contentType = request.headers.get("content-type") || "";
    const isMultipart = contentType
      .toLowerCase()
      .includes("multipart/form-data");

    const response = isMultipart
      ? await fetch(`${getApiBaseUrl()}/products`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: await request.formData(),
          cache: "no-store",
        })
      : await fetch(`${getApiBaseUrl()}/products`, {
          method: "POST",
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
        {
          message: upstreamMessage(payload, "Product creation failed."),
        },
        { status: response.status },
      );
    }

    return NextResponse.json(payload, {
      status: response.status,
    });
  } catch (error) {
    console.error("Admin products POST error:", error);

    return NextResponse.json(
      { message: "Unable to create product." },
      { status: 500 },
    );
  }
}
