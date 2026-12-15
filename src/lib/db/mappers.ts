import { getCarrierByCode, isKnownCarrierCode } from "@/lib/carriers/catalog";
import {
  formatCarrierMessage,
  formatLocationName,
  isGenericCountryLocation,
} from "@/lib/format";
import type { CarrierCode, Shipment, ShipmentStatus, TrackingEvent } from "@/types/shipment";

export interface ShipmentRow {
  id: string;
  tracking_number: string;
  carrier_code: string;
  carrier_name: string;
  title: string | null;
  status: ShipmentStatus;
  status_detail: string | null;
  origin_location: string | null;
  destination_location: string | null;
  estimated_delivery_at: string | null;
  delivered_at: string | null;
  last_checkpoint_at: string | null;
  last_synced_at: string | null;
  provider_tracking_id: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface TrackingEventRow {
  id: string;
  shipment_id: string;
  status: ShipmentStatus;
  message: string;
  location: string | null;
  occurred_at: string;
  external_event_hash: string;
  raw_payload: Record<string, unknown> | null;
  created_at: string;
}

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local to use Live Mode."
    );
    this.name = "SupabaseNotConfiguredError";
  }
}

export class DuplicateShipmentError extends Error {
  constructor(trackingNumber: string, carrierName: string) {
    super(`Shipment ${trackingNumber} (${carrierName}) is already saved in Live Mode.`);
    this.name = "DuplicateShipmentError";
  }
}

function extractCoordinates(raw: Record<string, unknown> | null): {
  latitude: number | null;
  longitude: number | null;
} {
  if (!raw || typeof raw !== "object") {
    return { latitude: null, longitude: null };
  }
  const coord = (raw.coordinate ?? raw.coordinates) as
    | { latitude?: unknown; longitude?: unknown; lat?: unknown; lng?: unknown }
    | undefined;
  const lat = coord?.latitude ?? coord?.lat;
  const lng = coord?.longitude ?? coord?.lng;
  if (typeof lat === "number" && Number.isFinite(lat) && typeof lng === "number" && Number.isFinite(lng)) {
    return { latitude: lat, longitude: lng };
  }
  return { latitude: null, longitude: null };
}

export function mapEventRowToDomain(row: TrackingEventRow): TrackingEvent {
  const { latitude, longitude } = extractCoordinates(row.raw_payload);
  return {
    id: row.id,
    shipmentId: row.shipment_id,
    status: row.status,
    message: formatCarrierMessage(row.message),
    location: formatLocationName(row.location),
    occurredAt: row.occurred_at,
    externalEventHash: row.external_event_hash,
    latitude,
    longitude,
  };
}

export function mapShipmentRowToDomain(
  row: ShipmentRow,
  eventRows: readonly TrackingEventRow[] = []
): Shipment {
  const carrierCode: CarrierCode = isKnownCarrierCode(row.carrier_code)
    ? row.carrier_code
    : "other";
  const carrierName = row.carrier_name || getCarrierByCode(carrierCode).name;

  const events = eventRows
    .map(mapEventRowToDomain)
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));

  const cleanedOrigin = formatLocationName(row.origin_location);
  const earliestCity =
    [...events].reverse().find((ev) => ev.location && !isGenericCountryLocation(ev.location))
      ?.location ?? null;
  const originLocation =
    (cleanedOrigin && !isGenericCountryLocation(cleanedOrigin) ? cleanedOrigin : null) ??
    earliestCity ??
    cleanedOrigin;

  const cleanedDestination = formatLocationName(row.destination_location);
  const destinationLocation =
    cleanedDestination && !isGenericCountryLocation(cleanedDestination)
      ? cleanedDestination
      : null;

  return {
    id: row.id,
    trackingNumber: row.tracking_number,
    carrierCode,
    carrierName,
    title: row.title,
    status: row.status,
    statusDetail: formatCarrierMessage(row.status_detail) || null,
    originLocation,
    destinationLocation,
    estimatedDeliveryAt: row.estimated_delivery_at,
    deliveredAt: row.delivered_at,
    lastCheckpointAt: row.last_checkpoint_at,
    lastSyncedAt: row.last_synced_at,
    providerTrackingId: row.provider_tracking_id,
    isArchived: row.is_archived,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    mode: "live",
    events,
  };
}

/**
 * Strips PostgREST `.or()` delimiter characters from user search input so
 * filter queries remain safe and predictable.
 */
export function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[,()%*\\]/g, " ").trim().replace(/\s+/g, " ");
}
