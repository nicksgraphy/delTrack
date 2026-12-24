import "server-only";

import { getCarrierByCode } from "@/lib/carriers/catalog";
import {
  DuplicateShipmentError,
  mapShipmentRowToDomain,
  sanitizePostgrestSearch,
  type ShipmentRow,
  type TrackingEventRow,
} from "@/lib/db/mappers";
import { getSupabaseServerClient } from "@/lib/db/supabase-server";
import type { ProviderTrackingSnapshot } from "@/lib/tracking/provider";
import type { ParsedUpdateShipmentInput, ShipmentQueryInput } from "@/lib/validation/shipment-schema";
import {
  compareShipmentsByComingSoon,
  type CarrierCode,
  type Shipment,
} from "@/types/shipment";

export interface CreateLiveShipmentRecord {
  trackingNumber: string;
  carrierCode: CarrierCode;
  title: string | null;
  snapshot?: ProviderTrackingSnapshot | null;
}

async function fetchEventsForShipmentIds(
  shipmentIds: readonly string[]
): Promise<Map<string, TrackingEventRow[]>> {
  const grouped = new Map<string, TrackingEventRow[]>();
  if (shipmentIds.length === 0) return grouped;

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("tracking_events")
    .select("*")
    .in("shipment_id", [...shipmentIds])
    .order("occurred_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load tracking events: ${error.message}`);
  }

  for (const row of (data ?? []) as TrackingEventRow[]) {
    const list = grouped.get(row.shipment_id) ?? [];
    list.push(row);
    grouped.set(row.shipment_id, list);
  }

  return grouped;
}

async function upsertTrackingEvents(
  shipmentId: string,
  snapshot: ProviderTrackingSnapshot
): Promise<void> {
  if (snapshot.events.length === 0) return;

  const supabase = getSupabaseServerClient();
  const rows = snapshot.events.map((event) => ({
    shipment_id: shipmentId,
    status: event.status,
    message: event.message,
    location: event.location,
    occurred_at: event.occurredAt,
    external_event_hash: event.externalEventHash,
    raw_payload: event.rawPayload ?? null,
  }));

  const { error } = await supabase
    .from("tracking_events")
    .upsert(rows, {
      onConflict: "shipment_id,external_event_hash",
      ignoreDuplicates: true,
    });

  if (error) {
    throw new Error(`Failed to persist tracking events: ${error.message}`);
  }
}

export async function listLiveShipments(query: ShipmentQueryInput): Promise<Shipment[]> {
  const supabase = getSupabaseServerClient();

  let builder = supabase.from("shipments").select("*");

  if (query.archived === "true") {
    builder = builder.eq("is_archived", true);
  } else if (query.archived === "false") {
    builder = builder.eq("is_archived", false);
  }

  if (query.status !== "all") {
    builder = builder.eq("status", query.status);
  }

  if (query.carrier !== "all") {
    builder = builder.eq("carrier_code", query.carrier);
  }

  const sanitizedSearch = sanitizePostgrestSearch(query.search);
  if (sanitizedSearch.length > 0) {
    const pattern = `%${sanitizedSearch}%`;
    builder = builder.or(
      [
        `tracking_number.ilike.${pattern}`,
        `title.ilike.${pattern}`,
        `carrier_name.ilike.${pattern}`,
        `origin_location.ilike.${pattern}`,
        `destination_location.ilike.${pattern}`,
        `status_detail.ilike.${pattern}`,
      ].join(",")
    );
  }

  if (query.sort === "eta_asc") {
    builder = builder.order("estimated_delivery_at", { ascending: true, nullsFirst: false });
  } else if (query.sort === "created_desc") {
    builder = builder.order("created_at", { ascending: false });
  } else {
    builder = builder.order("updated_at", { ascending: false });
  }

  const { data, error } = await builder;
  if (error) {
    throw new Error(`Failed to query shipments: ${error.message}`);
  }

  const rows = (data ?? []) as ShipmentRow[];
  const eventsByShipmentId = await fetchEventsForShipmentIds(rows.map((r) => r.id));

  const mapped = rows.map((row) =>
    mapShipmentRowToDomain(row, eventsByShipmentId.get(row.id) ?? [])
  );

  if (query.sort === "coming_soon") {
    return mapped.sort(compareShipmentsByComingSoon);
  }

  return mapped;
}

export async function getLiveShipmentById(id: string): Promise<Shipment | null> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("shipments")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    // PostgreSQL invalid UUID syntax (22P02) -> treat cleanly as not found
    if (error.code === "22P02") {
      return null;
    }
    throw new Error(`Failed to fetch shipment: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const row = data as ShipmentRow;
  const eventsByShipmentId = await fetchEventsForShipmentIds([row.id]);
  return mapShipmentRowToDomain(row, eventsByShipmentId.get(row.id) ?? []);
}

export async function findLiveShipmentByProviderOrTracking(
  providerTrackingId: string | null,
  trackingNumber: string
): Promise<Shipment | null> {
  const supabase = getSupabaseServerClient();

  if (providerTrackingId) {
    const byProvider = await supabase
      .from("shipments")
      .select("*")
      .eq("provider_tracking_id", providerTrackingId)
      .maybeSingle();

    if (byProvider.data) {
      const row = byProvider.data as ShipmentRow;
      const eventsByShipmentId = await fetchEventsForShipmentIds([row.id]);
      return mapShipmentRowToDomain(row, eventsByShipmentId.get(row.id) ?? []);
    }
  }

  const byNumber = await supabase
    .from("shipments")
    .select("*")
    .eq("tracking_number", trackingNumber)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (byNumber.error) {
    throw new Error(`Failed to find shipment for webhook: ${byNumber.error.message}`);
  }

  if (!byNumber.data) {
    return null;
  }

  const row = byNumber.data as ShipmentRow;
  const eventsByShipmentId = await fetchEventsForShipmentIds([row.id]);
  return mapShipmentRowToDomain(row, eventsByShipmentId.get(row.id) ?? []);
}

export async function createLiveShipment(input: CreateLiveShipmentRecord): Promise<Shipment> {
  const supabase = getSupabaseServerClient();
  const carrier = getCarrierByCode(input.carrierCode);
  const snapshot = input.snapshot ?? null;

  const insertPayload = {
    tracking_number: input.trackingNumber,
    carrier_code: carrier.code,
    carrier_name: carrier.name,
    title: input.title,
    status: snapshot?.status ?? "pending",
    status_detail:
      snapshot?.statusDetail ?? "Saved to DelTrack — awaiting carrier tracking updates",
    origin_location: snapshot?.originLocation ?? null,
    destination_location: snapshot?.destinationLocation ?? null,
    estimated_delivery_at: snapshot?.estimatedDeliveryAt ?? null,
    delivered_at: snapshot?.deliveredAt ?? null,
    last_checkpoint_at: snapshot?.lastCheckpointAt ?? null,
    last_synced_at: snapshot?.syncedAt ?? null,
    provider_tracking_id: snapshot?.providerTrackingId ?? null,
  };

  const { data, error } = await supabase
    .from("shipments")
    .insert(insertPayload)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new DuplicateShipmentError(input.trackingNumber, carrier.name);
    }
    throw new Error(`Failed to save shipment: ${error.message}`);
  }

  const createdRow = data as ShipmentRow;
  if (snapshot) {
    await upsertTrackingEvents(createdRow.id, snapshot);
  }

  const eventsByShipmentId = await fetchEventsForShipmentIds([createdRow.id]);
  return mapShipmentRowToDomain(createdRow, eventsByShipmentId.get(createdRow.id) ?? []);
}

export async function syncLiveShipmentSnapshot(
  id: string,
  snapshot: ProviderTrackingSnapshot
): Promise<Shipment | null> {
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("shipments")
    .update({
      status: snapshot.status,
      status_detail: snapshot.statusDetail,
      origin_location: snapshot.originLocation,
      destination_location: snapshot.destinationLocation,
      estimated_delivery_at: snapshot.estimatedDeliveryAt,
      delivered_at: snapshot.deliveredAt,
      last_checkpoint_at: snapshot.lastCheckpointAt,
      last_synced_at: snapshot.syncedAt,
      provider_tracking_id: snapshot.providerTrackingId,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to update synced shipment: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  await upsertTrackingEvents(id, snapshot);

  const row = data as ShipmentRow;
  const eventsByShipmentId = await fetchEventsForShipmentIds([row.id]);
  return mapShipmentRowToDomain(row, eventsByShipmentId.get(row.id) ?? []);
}

export async function updateLiveShipment(
  id: string,
  patch: ParsedUpdateShipmentInput
): Promise<Shipment | null> {
  const supabase = getSupabaseServerClient();
  const updateFields: Record<string, unknown> = {};

  if (patch.title !== undefined) {
    updateFields.title = patch.title;
  }
  if (patch.carrierCode !== undefined) {
    const carrier = getCarrierByCode(patch.carrierCode);
    updateFields.carrier_code = carrier.code;
    updateFields.carrier_name = carrier.name;
  }
  if (patch.destinationLocation !== undefined) {
    updateFields.destination_location = patch.destinationLocation;
  }
  if (patch.isArchived !== undefined) {
    updateFields.is_archived = patch.isArchived;
  }

  const { data, error } = await supabase
    .from("shipments")
    .update(updateFields)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    if (error.code === "22P02") {
      return null;
    }
    if (error.code === "23505") {
      throw new DuplicateShipmentError("this tracking number", "that carrier");
    }
    throw new Error(`Failed to update shipment: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const row = data as ShipmentRow;
  const eventsByShipmentId = await fetchEventsForShipmentIds([row.id]);
  return mapShipmentRowToDomain(row, eventsByShipmentId.get(row.id) ?? []);
}

export async function deleteLiveShipment(id: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("shipments")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "22P02") {
      return false;
    }
    throw new Error(`Failed to delete shipment: ${error.message}`);
  }

  return Boolean(data);
}
