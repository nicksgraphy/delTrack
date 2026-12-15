import { NextResponse } from "next/server";
import { buildLiveStatusMeta, handleApiError } from "@/lib/api/route-helpers";
import { SupabaseNotConfiguredError } from "@/lib/db/mappers";
import {
  getLiveShipmentById,
  syncLiveShipmentSnapshot,
} from "@/lib/db/shipments-repository";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";
import { getLiveTrackingProvider } from "@/lib/tracking/registry";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    if (!isSupabaseConfigured()) {
      throw new SupabaseNotConfiguredError();
    }

    const { id } = await context.params;
    const existing = await getLiveShipmentById(id);

    if (!existing) {
      return NextResponse.json(
        { error: "Shipment not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    const provider = getLiveTrackingProvider();
    if (!provider.isConfigured()) {
      return NextResponse.json(
        {
          shipment: existing,
          synced: false,
          message:
            "No live carrier API configured. Set TRACKING_PROVIDER and TRACKING_API_KEY in .env.local to sync carrier checkpoints.",
          meta: buildLiveStatusMeta(),
        },
        { status: 200 }
      );
    }

    const lookupRequest = {
      trackingNumber: existing.trackingNumber,
      carrierCode: existing.carrierCode,
      title: existing.title,
    };

    const snapshot =
      (await provider.fetchTracking(lookupRequest)) ??
      (await provider.registerAndFetch(lookupRequest));

    if (!snapshot) {
      return NextResponse.json(
        {
          shipment: existing,
          synced: false,
          message: "Carrier has not published tracking checkpoints for this number yet.",
          meta: buildLiveStatusMeta(),
        },
        { status: 200 }
      );
    }

    const updated = await syncLiveShipmentSnapshot(id, snapshot);

    return NextResponse.json(
      {
        shipment: updated ?? existing,
        synced: true,
        meta: buildLiveStatusMeta(),
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
