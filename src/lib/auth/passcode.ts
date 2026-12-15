import { createHmac, timingSafeEqual } from "node:crypto";

export const PASSCODE_COOKIE_NAME = "deltrack_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSigningSecret(passcode: string): string {
  const customSalt = (process.env.APP_SESSION_SECRET ?? "").trim();
  return `${passcode}::${customSalt || "deltrack-personal-session-v1"}`;
}

export function getConfiguredPasscode(): string {
  return (process.env.APP_PASSCODE ?? "").trim();
}

export function isPasscodeEnabled(): boolean {
  return getConfiguredPasscode().length > 0;
}

function hmacHex(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data, "utf8").digest("hex");
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Constant-time passcode verification via keyed HMAC digests so input length
 * and character timing cannot leak the configured passcode.
 */
export function verifyPasscode(input: string, expected: string): boolean {
  const cleanExpected = expected.trim();
  if (!cleanExpected) return false;

  const key = "deltrack-passcode-compare-v1";
  const digestInput = hmacHex(key, input.trim());
  const digestExpected = hmacHex(key, cleanExpected);
  return safeEqualStrings(digestInput, digestExpected);
}

export function createSessionToken(passcode: string, nowMs = Date.now()): string {
  const exp = Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS;
  const payload = `v1.${exp}`;
  const sig = hmacHex(getSigningSecret(passcode), payload);
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  passcode: string,
  nowMs = Date.now()
): boolean {
  if (!token || !passcode.trim()) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [version, expStr, providedSig] = parts;
  if (version !== "v1" || !/^\d+$/.test(expStr) || !/^[0-9a-f]{64}$/i.test(providedSig)) {
    return false;
  }

  const exp = Number(expStr);
  const nowSec = Math.floor(nowMs / 1000);
  if (exp <= nowSec) {
    return false;
  }

  const expectedSig = hmacHex(getSigningSecret(passcode), `${version}.${expStr}`);
  return safeEqualStrings(providedSig.toLowerCase(), expectedSig.toLowerCase());
}

/**
 * Prevents open redirects after unlocking by allowing only clean internal paths.
 */
export function sanitizeRedirectPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/unlock")) {
    return "/";
  }
  return trimmed;
}
