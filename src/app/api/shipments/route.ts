import { NextResponse } from "next/server";
import {
  buildLiveStatusMeta,
  handleApiError,
  readJsonBody,
} from "@/lib/api/route-helpers";
import { detectCarrier } from "@/lib/carriers/detect";
import { SupabaseNotConfiguredError } from "@/lib/db/mappers";
import { createLiveShipment, listLiveShipments } from "@/lib/db/shipments-repository";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";
import type { ProviderTrackingSnapshot, TrackingProvider } from "@/lib/tracking/provider";
import { getLiveTrackingProvider } from "@/lib/tracking/registry";
import {
  createShipmentSchema,
  shipmentQuerySchema,
} from "@/lib/validation/shipment-schema";
import { computeShipmentCounts, type CarrierCode } from "@/types/shipment";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hasLiveCarrierInfo(snapshot: ProviderTrackingSnapshot | null): boolean {
  if (!snapshot) return false;
  return snapshot.events.length > 0 || snapshot.status !== "pending";
}

/**
 * Registers a new shipment with the carrier provider and waits briefly for the
 * initial carrier scan to arrive (AfterShip typically fetches UPS/FedEx/USPS
 * checkpoints within 3–8 seconds of creation) so the user immediately sees
 * live status without needing a manual refresh.
 */
async function registerAndWaitForInitialSync(
  provider: TrackingProvider,
  request: { trackingNumber: string; carrierCode: CarrierCode; title: string | null }
): Promise<ProviderTrackingSnapshot | null> {
  let snapshot = await provider.registerAndFetch(request);
  if (hasLiveCarrierInfo(snapshot)) {
    return snapshot;
  }

  // Poll up to 6 times (2s apart = ~12s max) until carrier checkpoints arrive
  const maxAttempts = 6;
  const delayMs = 2000;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    await sleep(delayMs);
    const polled = await provider.fetchTracking(request);
    if (polled) {
      snapshot = polled;
      if (hasLiveCarrierInfo(polled)) {
        return polled;
      }
    }
  }

  return snapshot;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = shipmentQuerySchema.parse({
      search: searchParams.get("search") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      carrier: searchParams.get("carrier") ?? undefined,
      archived: searchParams.get("archived") ?? undefined,
      sort: searchParams.get("sort") ?? undefined,
    });

    if (!isSupabaseConfigured()) {
      throw new SupabaseNotConfiguredError();
    }

    const shipments = await listLiveShipments(query);
    const counts = computeShipmentCounts(shipments);

    return NextResponse.json(
      {
        shipments,
        counts,
        meta: buildLiveStatusMeta(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = createShipmentSchema.parse(body);

    if (!isSupabaseConfigured()) {
      throw new SupabaseNotConfiguredError();
    }

    const detection = detectCarrier(parsed.trackingNumber);
    const carrierCode: CarrierCode =
      parsed.carrierCode ?? detection.detected?.carrierCode ?? "other";

    let snapshot: ProviderTrackingSnapshot | null = null;
    let syncWarning: string | null = null;

    const provider = getLiveTrackingProvider();
    if (provider.isConfigured()) {
      try {
        snapshot = await registerAndWaitForInitialSync(provider, {
          trackingNumber: parsed.trackingNumber,
          carrierCode,
          title: parsed.title,
        });
      } catch (providerErr) {
        console.error("[DelTrack Provider Sync Warning]", providerErr);
        syncWarning =
          "Shipment saved, though carrier updates are taking a moment to appear.";
      }
    }

    const shipment = await createLiveShipment({
      trackingNumber: parsed.trackingNumber,
      carrierCode,
      title: parsed.title,
      snapshot,
    });

    return NextResponse.json(
      {
        shipment,
        syncWarning,
        meta: buildLiveStatusMeta(),
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
