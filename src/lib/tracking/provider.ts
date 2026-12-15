import type { CarrierCode, ShipmentStatus } from "@/types/shipment";

export type TrackingProviderId = "none" | "aftership" | "generic_http";

export interface ProviderTrackingCheckpoint {
  status: ShipmentStatus;
  message: string;
  location: string | null;
  occurredAt: string;
  externalEventHash: string;
  rawPayload?: Record<string, unknown>;
}

export interface ProviderTrackingSnapshot {
  providerName: TrackingProviderId;
  providerTrackingId: string | null;
  status: ShipmentStatus;
  statusDetail: string | null;
  originLocation: string | null;
  destinationLocation: string | null;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  lastCheckpointAt: string | null;
  syncedAt: string;
  events: ProviderTrackingCheckpoint[];
}

export interface TrackingLookupRequest {
  trackingNumber: string;
  carrierCode: CarrierCode;
  title?: string | null;
}

export interface TrackingProvider {
  readonly id: TrackingProviderId;
  readonly displayName: string;
  isConfigured(): boolean;
  registerAndFetch(request: TrackingLookupRequest): Promise<ProviderTrackingSnapshot | null>;
  fetchTracking(request: TrackingLookupRequest): Promise<ProviderTrackingSnapshot | null>;
}

export class TrackingProviderError extends Error {
  readonly providerId: TrackingProviderId;
  readonly statusCode: number;

  constructor(providerId: TrackingProviderId, message: string, statusCode = 502) {
    super(message);
    this.name = "TrackingProviderError";
    this.providerId = providerId;
    this.statusCode = statusCode;
  }
}

/**
 * Normalizes carrier aggregator status strings (AfterShip, Ship24, EasyPost,
 * generic carrier APIs) into DelTrack's canonical ShipmentStatus union.
 */
export function normalizeExternalStatus(raw: string | null | undefined): ShipmentStatus {
  if (!raw) return "pending";

  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  switch (normalized) {
    case "info_received":
    case "inforeceived":
    case "pre_transit":
    case "label_created":
      return "info_received";

    case "in_transit":
    case "intransit":
    case "transit":
    case "available_for_pickup":
    case "availableforpickup":
      return "in_transit";

    case "out_for_delivery":
    case "outfordelivery":
      return "out_for_delivery";

    case "delivered":
      return "delivered";

    case "exception":
    case "attemptfail":
    case "attempt_fail":
    case "failure":
    case "return_to_sender":
    case "delayed":
    case "error":
      return "exception";

    case "expired":
    case "cancelled":
    case "canceled":
      return "expired";

    default:
      return "pending";
  }
}

/**
 * Produces a deterministic idempotency hash for a tracking checkpoint so
 * refreshing a shipment never inserts duplicate timeline rows.
 */
export function buildEventHash(input: {
  occurredAt: string;
  status: ShipmentStatus;
  message: string;
  location: string | null;
}): string {
  const canonical = [
    input.occurredAt.trim(),
    input.status,
    input.message.trim().toLowerCase(),
    (input.location ?? "").trim().toLowerCase(),
  ].join("|");

  // Fast deterministic 64-bit FNV-1a pair (no Node crypto dependency required in pure helpers)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < canonical.length; i += 1) {
    const ch = canonical.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

export function normalizeIsoTimestamp(value: unknown, fallback?: string): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return fallback ?? null;
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return fallback ?? null;
  }
  return new Date(parsed).toISOString();
}
