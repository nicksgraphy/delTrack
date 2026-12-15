import { NextResponse } from "next/server";
import { buildLiveStatusMeta, handleApiError } from "@/lib/api/route-helpers";
import { SupabaseNotConfiguredError } from "@/lib/db/mappers";
import {
  listLiveShipments,
  syncLiveShipmentSnapshot,
} from "@/lib/db/shipments-repository";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";
import { getLiveTrackingProvider } from "@/lib/tracking/registry";
import { computeShipmentCounts, type Shipment } from "@/types/shipment";

/**
 * Syncs all active, non-delivered shipments from the configured carrier provider
 * so opening the app always presents up-to-date statuses without manual refresh.
 */
export async function POST() {
  try {
    if (!isSupabaseConfigured()) {
      throw new SupabaseNotConfiguredError();
    }

    const allShipments = await listLiveShipments({
      search: "",
      status: "all",
      carrier: "all",
      archived: "all",
      sort: "updated_desc",
    });

    const provider = getLiveTrackingProvider();
    if (!provider.isConfigured()) {
      return NextResponse.json(
        {
          shipments: allShipments,
          counts: computeShipmentCounts(allShipments),
          syncedCount: 0,
          meta: buildLiveStatusMeta(),
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const targets = allShipments.filter(
      (s) => !s.isArchived && s.status !== "delivered" && s.status !== "expired"
    );

    const updatedById = new Map<string, Shipment>();
    let syncedCount = 0;

    await Promise.allSettled(
      targets.map(async (shipment) => {
        const lookup = {
          trackingNumber: shipment.trackingNumber,
          carrierCode: shipment.carrierCode,
          title: shipment.title,
        };

        const snapshot =
          (await provider.fetchTracking(lookup)) ??
          (await provider.registerAndFetch(lookup));

        if (!snapshot) return;

        const saved = await syncLiveShipmentSnapshot(shipment.id, snapshot);
        if (saved) {
          updatedById.set(saved.id, saved);
          syncedCount += 1;
        }
      })
    );

    const merged = allShipments
      .map((s) => updatedById.get(s.id) ?? s)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    return NextResponse.json(
      {
        shipments: merged,
        counts: computeShipmentCounts(merged),
        syncedCount,
        meta: buildLiveStatusMeta(),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
