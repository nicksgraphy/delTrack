import "server-only";

import { AfterShipTrackingProvider } from "@/lib/tracking/adapters/aftership-provider";
import { GenericHttpTrackingProvider } from "@/lib/tracking/adapters/generic-http-provider";
import { NoopTrackingProvider } from "@/lib/tracking/adapters/none-provider";
import type { TrackingProvider, TrackingProviderId } from "@/lib/tracking/provider";

export interface LiveTrackingConfigStatus {
  providerId: TrackingProviderId;
  displayName: string;
  configured: boolean;
}

/**
 * Resolves the active server-only tracking provider from environment variables.
 * Secret API keys are read strictly on the server and never exposed to clients.
 */
export function getLiveTrackingProvider(): TrackingProvider {
  const providerEnv = (process.env.TRACKING_PROVIDER ?? "none").trim().toLowerCase();
  const apiKey = process.env.TRACKING_API_KEY ?? "";
  const baseUrl = process.env.TRACKING_API_BASE_URL ?? "";

  if (providerEnv === "aftership") {
    const provider = new AfterShipTrackingProvider(apiKey, baseUrl || undefined);
    return provider.isConfigured() ? provider : new NoopTrackingProvider();
  }

  if (providerEnv === "generic_http") {
    const provider = new GenericHttpTrackingProvider(baseUrl, apiKey);
    return provider.isConfigured() ? provider : new NoopTrackingProvider();
  }

  return new NoopTrackingProvider();
}

export function getLiveTrackingConfigStatus(): LiveTrackingConfigStatus {
  const provider = getLiveTrackingProvider();
  return {
    providerId: provider.id,
    displayName: provider.displayName,
    configured: provider.isConfigured(),
  };
}
