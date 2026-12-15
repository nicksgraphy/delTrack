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

export interface GenericTrackingEventRaw {
  status?: string;
  message?: string;
  location?: string | null;
  occurredAt?: string;
  timestamp?: string;
}

export interface GenericTrackingPayloadRaw {
  id?: string;
  status?: string;
  statusDetail?: string | null;
  originLocation?: string | null;
  destinationLocation?: string | null;
  estimatedDeliveryAt?: string | null;
  deliveredAt?: string | null;
  events?: GenericTrackingEventRaw[];
}

/**
 * Pure mapper converting a generic REST tracking response into DelTrack's normalized snapshot.
 */
export function mapGenericTrackingPayload(
  payload: GenericTrackingPayloadRaw,
  syncedAt = new Date().toISOString()
): ProviderTrackingSnapshot {
  const rawEvents = Array.isArray(payload.events) ? payload.events : [];

  const events: ProviderTrackingCheckpoint[] = rawEvents
    .map((item) => {
      const occurredAt =
        normalizeIsoTimestamp(item.occurredAt ?? item.timestamp, syncedAt) ?? syncedAt;
      const status = normalizeExternalStatus(item.status);
      const message = (item.message || "Carrier status update").trim();
      const location =
        typeof item.location === "string" && item.location.trim().length > 0
          ? item.location.trim()
          : null;

      return {
        status,
        message,
        location,
        occurredAt,
        externalEventHash: buildEventHash({ occurredAt, status, message, location }),
        rawPayload: item as Record<string, unknown>,
      };
    })
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));

  const status = normalizeExternalStatus(payload.status ?? events[0]?.status);
  const latestEvent = events[0] ?? null;

  return {
    providerName: "generic_http",
    providerTrackingId: payload.id ?? null,
    status,
    statusDetail: payload.statusDetail ?? latestEvent?.message ?? null,
    originLocation: payload.originLocation ?? null,
    destinationLocation: payload.destinationLocation ?? null,
    estimatedDeliveryAt: normalizeIsoTimestamp(payload.estimatedDeliveryAt),
    deliveredAt:
      normalizeIsoTimestamp(payload.deliveredAt) ??
      (status === "delivered" ? latestEvent?.occurredAt ?? null : null),
    lastCheckpointAt: latestEvent?.occurredAt ?? null,
    syncedAt,
    events,
  };
}

/**
 * Pluggable generic HTTP adapter for connecting any custom carrier proxy or
 * third-party tracking aggregator behind a unified JSON contract:
 *   POST {BASE_URL}/trackings  { trackingNumber, carrierCode, title }
 *   GET  {BASE_URL}/trackings/{carrierCode}/{trackingNumber}
 */
export class GenericHttpTrackingProvider implements TrackingProvider {
  readonly id = "generic_http" as const;
  readonly displayName = "Generic HTTP Tracking API";
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl.trim().replace(/\/+$/, "");
    this.apiKey = apiKey.trim();
  }

  isConfigured(): boolean {
    return this.baseUrl.length > 0 && this.apiKey.length > 0;
  }

  private async request(path: string, init: RequestInit): Promise<GenericTrackingPayloadRaw | null> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        ...(init.headers ?? {}),
      },
      cache: "no-store",
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new TrackingProviderError(
        this.id,
        `Tracking API responded with HTTP ${response.status}`,
        response.status
      );
    }

    return (await response.json()) as GenericTrackingPayloadRaw;
  }

  async registerAndFetch(
    request: TrackingLookupRequest
  ): Promise<ProviderTrackingSnapshot | null> {
    if (!this.isConfigured()) return null;

    const payload = await this.request("/trackings", {
      method: "POST",
      body: JSON.stringify({
        trackingNumber: request.trackingNumber,
        carrierCode: request.carrierCode,
        title: request.title ?? null,
      }),
    });

    return payload ? mapGenericTrackingPayload(payload) : null;
  }

  async fetchTracking(
    request: TrackingLookupRequest
  ): Promise<ProviderTrackingSnapshot | null> {
    if (!this.isConfigured()) return null;

    const carrier = encodeURIComponent(request.carrierCode);
    const num = encodeURIComponent(request.trackingNumber);
    const payload = await this.request(`/trackings/${carrier}/${num}`, {
      method: "GET",
    });

    return payload ? mapGenericTrackingPayload(payload) : null;
  }
}
