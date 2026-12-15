import {
  formatCarrierMessage,
  formatLocationName,
  isGenericCountryLocation,
} from "@/lib/format";
import {
  buildEventHash,
  normalizeExternalStatus,
  normalizeIsoTimestamp,
  TrackingProviderError,
  type ProviderTrackingCheckpoint,
  type ProviderTrackingSnapshot,
  type TrackingLookupRequest,
  type TrackingProvider,
} from "@/lib/tracking/provider";
import type { CarrierCode } from "@/types/shipment";

const AFTERSHIP_DEFAULT_BASE_URL = "https://api.aftership.com/tracking/2024-10";

const AFTERSHIP_SLUG_MAP: Record<CarrierCode, string | null> = {
  ups: "ups",
  usps: "usps",
  fedex: "fedex",
  dhl: "dhl",
  amazon: "amazon",
  ontrac: "ontrac",
  lasership: "lasership",
  canada_post: "canada-post",
  royal_mail: "royal-mail",
  other: null,
};

interface AfterShipCheckpointRaw {
  tag?: string;
  subtag_message?: string;
  message?: string;
  location?: string | null;
  city?: string | null;
  state?: string | null;
  country_iso3?: string | null;
  checkpoint_time?: string;
  checkpoint_date?: string;
  created_at?: string;
}

export interface AfterShipTrackingRaw {
  id?: string;
  tag?: string;
  subtag_message?: string;
  origin_city?: string | null;
  origin_state?: string | null;
  destination_city?: string | null;
  destination_state?: string | null;
  expected_delivery?: string | null;
  scheduled_delivery_date?: string | null;
  courier_estimated_delivery_date?: { estimated_delivery_date?: string | null } | null;
  shipment_delivery_date?: string | null;
  checkpoints?: AfterShipCheckpointRaw[];
}

function joinLocation(parts: Array<string | null | undefined>): string | null {
  const filtered = parts
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter((p) => p.length > 0);
  return filtered.length > 0 ? filtered.join(", ") : null;
}

/**
 * Pure mapper converting an AfterShip tracking object (2024-10 or v4) into DelTrack's normalized snapshot.
 */
export function mapAfterShipTrackingPayload(
  tracking: AfterShipTrackingRaw,
  syncedAt = new Date().toISOString()
): ProviderTrackingSnapshot {
  const checkpoints = Array.isArray(tracking.checkpoints) ? tracking.checkpoints : [];

  const events: ProviderTrackingCheckpoint[] = checkpoints
    .map((cp) => {
      const occurredAt =
        normalizeIsoTimestamp(cp.checkpoint_date ?? cp.checkpoint_time ?? cp.created_at, syncedAt) ??
        syncedAt;
      const status = normalizeExternalStatus(cp.tag);
      const message = formatCarrierMessage(
        cp.message || cp.subtag_message || "Tracking update received"
      );
      const rawLocation =
        joinLocation([cp.city, cp.state]) ||
        (cp.location && cp.location.trim()) ||
        joinLocation([cp.country_iso3]);
      const location = formatLocationName(rawLocation);

      return {
        status,
        message,
        location,
        occurredAt,
        externalEventHash: buildEventHash({ occurredAt, status, message, location }),
        rawPayload: cp as Record<string, unknown>,
      };
    })
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));

  const status = normalizeExternalStatus(tracking.tag);
  const latestEvent = events[0] ?? null;
  const earliestEvent = events[events.length - 1] ?? null;
  const earliestCityEvent =
    [...events].reverse().find((ev) => ev.location && !isGenericCountryLocation(ev.location)) ??
    null;

  const deliveredAt =
    normalizeIsoTimestamp(tracking.shipment_delivery_date) ??
    (status === "delivered" ? latestEvent?.occurredAt ?? null : null);

  const estimatedDeliveryAt = normalizeIsoTimestamp(
    tracking.expected_delivery ??
      tracking.scheduled_delivery_date ??
      tracking.courier_estimated_delivery_date?.estimated_delivery_date
  );

  const rawOrigin = formatLocationName(joinLocation([tracking.origin_city, tracking.origin_state]));
  const originLocation =
    (rawOrigin && !isGenericCountryLocation(rawOrigin) ? rawOrigin : null) ??
    earliestCityEvent?.location ??
    rawOrigin ??
    earliestEvent?.location ??
    null;

  const rawDest = formatLocationName(
    joinLocation([tracking.destination_city, tracking.destination_state])
  );
  const destinationLocation = rawDest && !isGenericCountryLocation(rawDest) ? rawDest : null;

  return {
    providerName: "aftership",
    providerTrackingId: tracking.id ?? null,
    status,
    statusDetail: formatCarrierMessage(tracking.subtag_message ?? latestEvent?.message ?? "") || null,
    originLocation,
    destinationLocation,
    estimatedDeliveryAt,
    deliveredAt,
    lastCheckpointAt: latestEvent?.occurredAt ?? null,
    syncedAt,
    events,
  };
}

export class AfterShipTrackingProvider implements TrackingProvider {
  readonly id = "aftership" as const;
  readonly displayName = "AfterShip API";
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(apiKey: string, baseUrl?: string) {
    this.apiKey = apiKey.trim();
    this.baseUrl = (baseUrl?.trim() || AFTERSHIP_DEFAULT_BASE_URL).replace(/\/+$/, "");
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  private async requestJson(path: string, init: RequestInit): Promise<AfterShipTrackingRaw | null> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "as-api-key": this.apiKey,
        ...(init.headers ?? {}),
      },
      cache: "no-store",
    });

    const json = (await response.json().catch(() => null)) as
      | {
          data?: AfterShipTrackingRaw & {
            tracking?: AfterShipTrackingRaw;
            trackings?: AfterShipTrackingRaw[];
          };
          meta?: { code?: number; message?: string };
        }
      | null;

    if (response.status === 404) {
      return null;
    }

    // 4003 = tracking already exists in AfterShip -> caller falls back to fetchTracking
    if (response.status === 400 && json?.meta?.code === 4003) {
      return null;
    }

    if (response.status === 403) {
      throw new TrackingProviderError(
        this.id,
        "AfterShip refused this request (403 Forbidden). Make sure your AfterShip API key has Tracking -> Trackings Write permission enabled (and that your AfterShip plan supports API tracking creation).",
        403
      );
    }

    if (!response.ok) {
      throw new TrackingProviderError(
        this.id,
        json?.meta?.message || `AfterShip request failed with HTTP ${response.status}`,
        response.status
      );
    }

    if (json?.data?.tracking) {
      return json.data.tracking;
    }

    if (Array.isArray(json?.data?.trackings) && json.data.trackings.length > 0) {
      return json.data.trackings[0] ?? null;
    }

    // AfterShip 2024-10 POST /trackings returns the tracking object directly under `data`
    if (json?.data && (json.data.id || json.data.tag || Array.isArray(json.data.checkpoints))) {
      return json.data;
    }

    return null;
  }

  async registerAndFetch(
    request: TrackingLookupRequest
  ): Promise<ProviderTrackingSnapshot | null> {
    if (!this.isConfigured()) return null;

    const slug = AFTERSHIP_SLUG_MAP[request.carrierCode];
    const body: Record<string, unknown> = {
      tracking_number: request.trackingNumber,
    };
    if (slug) body.slug = slug;
    if (request.title) body.title = request.title;

    const created = await this.requestJson("/trackings", {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (created) {
      return mapAfterShipTrackingPayload(created);
    }

    return this.fetchTracking(request);
  }

  async fetchTracking(
    request: TrackingLookupRequest
  ): Promise<ProviderTrackingSnapshot | null> {
    if (!this.isConfigured()) return null;

    const slug = AFTERSHIP_SLUG_MAP[request.carrierCode];
    const params = new URLSearchParams({
      tracking_numbers: request.trackingNumber,
    });
    if (slug) {
      params.set("slug", slug);
    }

    // AfterShip 2024-10 query endpoint (with carrier slug if known)
    const tracking = await this.requestJson(`/trackings?${params.toString()}`, {
      method: "GET",
    });

    if (tracking) {
      return mapAfterShipTrackingPayload(tracking);
    }

    // Retry without slug in case AfterShip registered the package under a sub-carrier or test courier
    if (slug) {
      const anyCarrier = await this.requestJson(
        `/trackings?${new URLSearchParams({ tracking_numbers: request.trackingNumber }).toString()}`,
        { method: "GET" }
      );
      if (anyCarrier) {
        return mapAfterShipTrackingPayload(anyCarrier);
      }
    }

    return null;
  }
}
