import type {
  ProviderTrackingSnapshot,
  TrackingLookupRequest,
  TrackingProvider,
} from "@/lib/tracking/provider";

/**
 * Default pluggable provider when no external carrier API key is configured.
 * Allows Live Mode to save and organize shipments in Supabase cleanly without
 * failing on missing external API credentials.
 */
export class NoopTrackingProvider implements TrackingProvider {
  readonly id = "none" as const;
  readonly displayName = "Manual / Unconfigured";

  isConfigured(): boolean {
    return false;
  }

  async registerAndFetch(
    request: TrackingLookupRequest
  ): Promise<ProviderTrackingSnapshot | null> {
    void request;
    return null;
  }

  async fetchTracking(
    request: TrackingLookupRequest
  ): Promise<ProviderTrackingSnapshot | null> {
    void request;
    return null;
  }
}
