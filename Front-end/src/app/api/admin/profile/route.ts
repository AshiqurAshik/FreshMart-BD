import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  ACCESS_COOKIE,
  getApiBaseUrl,
  readJson,
  upstreamMessage,
} from "@/lib/auth-server";

const ALLOWED_ROLES = new Set(["admin", "super_admin"]);

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name cannot be empty.")
    .max(100, "Name must be at most 100 characters.")
    .optional(),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(150, "Email must be at most 150 characters.")
    .optional(),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number cannot be empty.")
    .max(20, "Phone number must be at most 20 characters.")
    .optional(),
});

type RawUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  account_status: string;
  created_at?: string;
  updated_at?: string;
};

function sanitizeUser(user: RawUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    account_status: user.account_status,
    created_at: user.created_at ?? null,
    updated_at: user.updated_at ?? null,
  };
}

async function fetchCurrentUser(token: string) {
  const response = await fetch(`${getApiBaseUrl()}/users/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const payload = await readJson(response);
  return { response, payload };
}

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

    const { response, payload } = await fetchCurrentUser(token);

    if (!response.ok) {
      return NextResponse.json(
        { message: upstreamMessage(payload, "Unable to load profile.") },
        { status: response.status },
      );
    }

    const user = payload as RawUser | null;

    if (!user?.id || !user.role || !ALLOWED_ROLES.has(user.role)) {
      return NextResponse.json(
        { message: "You do not have permission to access the admin profile." },
        { status: 403 },
      );
    }

    return NextResponse.json({ user: sanitizeUser(user) }, { status: 200 });
  } catch (error) {
    console.error("Admin profile GET error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the profile server." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required. Please login again." },
        { status: 401 },
      );
    }

    const current = await fetchCurrentUser(token);

    if (!current.response.ok) {
      return NextResponse.json(
        { message: upstreamMessage(current.payload, "Unable to verify admin session.") },
        { status: current.response.status },
      );
    }

    const currentUser = current.payload as RawUser | null;

    if (!currentUser?.id || !ALLOWED_ROLES.has(currentUser.role)) {
      return NextResponse.json(
        { message: "You do not have permission to update this profile." },
        { status: 403 },
      );
    }

    const rawBody = await request.json().catch(() => null);

    if (!rawBody || typeof rawBody !== "object") {
      return NextResponse.json(
        { message: "Invalid profile update payload." },
        { status: 400 },
      );
    }

    const input = rawBody as {
      name?: unknown;
      email?: unknown;
      phone?: unknown;
    };

    const normalized: { name?: string; email?: string; phone?: string } = {};

    if (typeof input.name === "string" && input.name.trim() !== "") {
      normalized.name = input.name.trim();
    }
    if (typeof input.email === "string" && input.email.trim() !== "") {
      normalized.email = input.email.trim();
    }
    if (typeof input.phone === "string" && input.phone.trim() !== "") {
      normalized.phone = input.phone.trim();
    }

    const validation = updateProfileSchema.safeParse(normalized);

    if (!validation.success) {
      return NextResponse.json(
        {
          message:
            validation.error.issues[0]?.message ?? "Invalid profile details.",
        },
        { status: 400 },
      );
    }

    if (Object.keys(validation.data).length === 0) {
      return NextResponse.json(
        { message: "Provide at least one field to update." },
        { status: 400 },
      );
    }

    const response = await fetch(`${getApiBaseUrl()}/users/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(validation.data),
      cache: "no-store",
    });

    const payload = await readJson(response);

    if (!response.ok) {
      return NextResponse.json(
        { message: upstreamMessage(payload, "Failed to update profile.") },
        { status: response.status },
      );
    }

    const data = payload as { message?: string; user?: RawUser } | null;

    return NextResponse.json(
      {
        message: data?.message || "Profile updated successfully.",
        user: data?.user ? sanitizeUser(data.user) : sanitizeUser(currentUser),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Admin profile PATCH error:", error);

    return NextResponse.json(
      { message: "Unable to update profile." },
      { status: 500 },
    );
  }
}
