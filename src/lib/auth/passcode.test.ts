import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createSessionToken,
  sanitizeRedirectPath,
  verifyPasscode,
  verifySessionToken,
} from "@/lib/auth/passcode";

describe("personal passcode auth", () => {
  it("verifies matching passcodes and rejects mismatches", () => {
    assert.equal(verifyPasscode("my-secret-pin", "my-secret-pin"), true);
    assert.equal(verifyPasscode(" my-secret-pin ", "my-secret-pin"), true);
    assert.equal(verifyPasscode("wrong-pin", "my-secret-pin"), false);
    assert.equal(verifyPasscode("", "my-secret-pin"), false);
  });

  it("creates and validates signed 30-day session tokens and rejects tampering or expiry", () => {
    const now = Date.parse("2026-12-14T18:00:00.000Z");
    const token = createSessionToken("nick-secret-123", now);

    assert.equal(verifySessionToken(token, "nick-secret-123", now + 60_000), true);
    assert.equal(verifySessionToken(token, "different-passcode", now + 60_000), false);
    assert.equal(verifySessionToken(`${token.slice(0, -1)}0`, "nick-secret-123", now + 60_000), false);

    // 31 days later -> expired
    const thirtyOneDaysMs = 31 * 24 * 60 * 60 * 1000;
    assert.equal(verifySessionToken(token, "nick-secret-123", now + thirtyOneDaysMs), false);
  });

  it("sanitizes post-unlock redirect paths against open redirects", () => {
    assert.equal(sanitizeRedirectPath("/shipments/abc-123"), "/shipments/abc-123");
    assert.equal(sanitizeRedirectPath("/history"), "/history");
    assert.equal(sanitizeRedirectPath("https://evil.example"), "/");
    assert.equal(sanitizeRedirectPath("//evil.example"), "/");
    assert.equal(sanitizeRedirectPath("/unlock"), "/");
    assert.equal(sanitizeRedirectPath(null), "/");
  });
});
