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
import type { ProviderTrackingSnapshot } from "@/lib/tracking/provider";
import { getLiveTrackingProvider } from "@/lib/tracking/registry";
import {
  createShipmentSchema,
  shipmentQuerySchema,
} from "@/lib/validation/shipment-schema";
import { computeShipmentCounts, type CarrierCode } from "@/types/shipment";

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
        snapshot = await provider.registerAndFetch({
          trackingNumber: parsed.trackingNumber,
          carrierCode,
          title: parsed.title,
        });
      } catch (providerErr) {
        console.error("[DelTrack Provider Sync Warning]", providerErr);
        syncWarning =
          providerErr instanceof Error
            ? `Saved to database, but live carrier sync failed: ${providerErr.message}`
            : "Saved to database, but live carrier sync failed.";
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
