import { NextResponse, type NextRequest } from "next/server";
import {
  getConfiguredPasscode,
  PASSCODE_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/passcode";

const PUBLIC_EXACT_PATHS = new Set([
  "/unlock",
  "/manifest.webmanifest",
  "/icon",
  "/apple-icon",
  "/favicon.ico",
]);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_EXACT_PATHS.has(pathname)) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  if (pathname.startsWith("/api/webhooks/")) return true;
  if (pathname.startsWith("/_next/")) return true;
  return false;
}

export function proxy(request: NextRequest) {
  const passcode = getConfiguredPasscode();

  // Passcode gate is opt-in via APP_PASSCODE env var (zero friction locally if unset)
  if (!passcode) {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;
  const sessionCookie = request.cookies.get(PASSCODE_COOKIE_NAME)?.value;
  const isAuthenticated = verifySessionToken(sessionCookie, passcode);

  // If already unlocked and visiting /unlock, redirect straight to dashboard
  if (pathname === "/unlock") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (isPublicPath(pathname) || isAuthenticated) {
    return NextResponse.next();
  }

  // Protect API endpoints cleanly with 401 JSON
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Authentication required.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  // Redirect unauthenticated page visits to /unlock preserving destination
  const unlockUrl = new URL("/unlock", request.url);
  const target = `${pathname}${search}`;
  if (target && target !== "/") {
    unlockUrl.searchParams.set("next", target);
  }
  return NextResponse.redirect(unlockUrl);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
