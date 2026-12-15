import { createHmac, timingSafeEqual } from "node:crypto";
import type { AfterShipTrackingRaw } from "@/lib/tracking/adapters/aftership-provider";
import { normalizeTrackingNumber } from "@/lib/carriers/detect";

export interface ExtractedAfterShipWebhook {
  event: string;
  providerTrackingId: string | null;
  trackingNumber: string;
  tracking: AfterShipTrackingRaw;
}

/**
 * Verifies AfterShip's `aftership-hmac-sha256` webhook header using
 * constant-time comparison against Base64(HMAC-SHA256(rawBody, secret)).
 */
export function verifyAfterShipWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  const cleanSecret = secret.trim();
  if (!cleanSecret || !signatureHeader) return false;

  const expected = createHmac("sha256", cleanSecret).update(rawBody, "utf8").digest("base64");
  const bufA = Buffer.from(signatureHeader.trim(), "utf8");
  const bufB = Buffer.from(expected, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Extracts normalized tracking information from AfterShip's webhook body
 * (`{ event, msg }` or `{ data: { tracking } }`).
 */
export function extractAfterShipWebhookTracking(
  payload: unknown
): ExtractedAfterShipWebhook | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;

  const event = typeof record.event === "string" ? record.event : "tracking_update";
  const msgCandidate =
    (record.msg && typeof record.msg === "object" ? record.msg : null) ??
    (record.data && typeof record.data === "object"
      ? ((record.data as Record<string, unknown>).tracking ?? record.data)
      : null);

  if (!msgCandidate || typeof msgCandidate !== "object") {
    return null;
  }

  const tracking = msgCandidate as AfterShipTrackingRaw & { tracking_number?: string };
  const rawNumber = typeof tracking.tracking_number === "string" ? tracking.tracking_number : "";
  const normalized = normalizeTrackingNumber(rawNumber);
  if (!normalized) return null;

  return {
    event,
    providerTrackingId: typeof tracking.id === "string" ? tracking.id : null,
    trackingNumber: normalized,
    tracking,
  };
}
