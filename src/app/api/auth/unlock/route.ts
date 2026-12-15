import { NextResponse } from "next/server";
import {
  createSessionToken,
  getConfiguredPasscode,
  PASSCODE_COOKIE_NAME,
  sanitizeRedirectPath,
  SESSION_TTL_SECONDS,
  verifyPasscode,
} from "@/lib/auth/passcode";

export async function POST(request: Request) {
  const expectedPasscode = getConfiguredPasscode();
  if (!expectedPasscode) {
    return NextResponse.json({ ok: true, redirectTo: "/" }, { status: 200 });
  }

  const body = (await request.json().catch(() => null)) as
    | { passcode?: unknown; next?: unknown }
    | null;

  const submitted = typeof body?.passcode === "string" ? body.passcode : "";
  const nextPath = sanitizeRedirectPath(typeof body?.next === "string" ? body.next : "/");

  if (!verifyPasscode(submitted, expectedPasscode)) {
    return NextResponse.json(
      { error: "Incorrect passcode. Please try again.", code: "INVALID_PASSCODE" },
      { status: 401 }
    );
  }

  const token = createSessionToken(expectedPasscode);
  const response = NextResponse.json(
    { ok: true, redirectTo: nextPath },
    { status: 200 }
  );

  response.cookies.set({
    name: PASSCODE_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return response;
}
