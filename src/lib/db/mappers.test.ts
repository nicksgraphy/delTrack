import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapShipmentRowToDomain,
  sanitizePostgrestSearch,
  type ShipmentRow,
  type TrackingEventRow,
} from "@/lib/db/mappers";

describe("mapShipmentRowToDomain", () => {
  it("maps snake_case PostgreSQL rows to camelCase domain models with sorted events", () => {
    const row: ShipmentRow = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      tracking_number: "1Z999AA10123456784",
      carrier_code: "ups",
      carrier_name: "UPS",
      title: "Mechanical Keyboard",
      status: "out_for_delivery",
      status_detail: "Out for delivery",
      origin_location: "Chicago, IL",
      destination_location: "Austin, TX",
      estimated_delivery_at: "2026-12-14T23:00:00.000Z",
      delivered_at: null,
      last_checkpoint_at: "2026-12-14T14:15:00.000Z",
      last_synced_at: "2026-12-14T14:30:00.000Z",
      provider_tracking_id: "as_123",
      is_archived: false,
      created_at: "2026-12-11T19:00:00.000Z",
      updated_at: "2026-12-14T14:30:00.000Z",
    };

    const events: TrackingEventRow[] = [
      {
        id: "ev-1",
        shipment_id: row.id,
        status: "in_transit",
        message: "Departed facility",
        location: "Dallas, TX",
        occurred_at: "2026-12-13T16:40:00.000Z",
        external_event_hash: "aaaa1111bbbb2222",
        raw_payload: null,
        created_at: "2026-12-13T16:45:00.000Z",
      },
      {
        id: "ev-2",
        shipment_id: row.id,
        status: "out_for_delivery",
        message: "Out for delivery",
        location: "Austin, TX",
        occurred_at: "2026-12-14T14:15:00.000Z",
        external_event_hash: "cccc3333dddd4444",
        raw_payload: null,
        created_at: "2026-12-14T14:20:00.000Z",
      },
    ];

    const domain = mapShipmentRowToDomain(row, events);
    assert.equal(domain.mode, "live");
    assert.equal(domain.trackingNumber, "1Z999AA10123456784");
    assert.equal(domain.carrierCode, "ups");
    assert.equal(domain.events.length, 2);
    assert.equal(domain.events[0]?.id, "ev-2");
    assert.equal(domain.events[1]?.id, "ev-1");
  });

  it("extracts GPS coordinates from checkpoint raw_payload when provided by AfterShip", () => {
    const row: ShipmentRow = {
      id: "550e8400-e29b-41d4-a716-446655440009",
      tracking_number: "ITD-0-12345678",
      carrier_code: "other",
      carrier_name: "Other Carrier",
      title: "Test Delivery",
      status: "delivered",
      status_detail: "Delivered",
      origin_location: "Reedley, California",
      destination_location: "Austin, Texas",
      estimated_delivery_at: null,
      delivered_at: "2026-12-14T23:31:06.000Z",
      last_checkpoint_at: "2026-12-14T23:31:06.000Z",
      last_synced_at: "2026-12-14T23:32:00.000Z",
      provider_tracking_id: "c61b9c63",
      is_archived: false,
      created_at: "2026-12-14T23:00:00.000Z",
      updated_at: "2026-12-14T23:32:00.000Z",
    };

    const events: TrackingEventRow[] = [
      {
        id: "ev-gps",
        shipment_id: row.id,
        status: "info_received",
        message: "Info received",
        location: "Lakewood, Colorado",
        occurred_at: "2026-12-14T23:31:02.000Z",
        external_event_hash: "1111222233334444",
        raw_payload: {
          coordinate: { latitude: 39.7047095, longitude: -105.0813734 },
        },
        created_at: "2026-12-14T23:32:00.000Z",
      },
    ];

    const domain = mapShipmentRowToDomain(row, events);
    assert.equal(domain.events[0]?.latitude, 39.7047095);
    assert.equal(domain.events[0]?.longitude, -105.0813734);
  });

  it("falls back to 'other' carrier code for unrecognized carrier slugs", () => {
    const row: ShipmentRow = {
      id: "550e8400-e29b-41d4-a716-446655440001",
      tracking_number: "CUSTOM999999",
      carrier_code: "mystery_express",
      carrier_name: "Mystery Express",
      title: null,
      status: "pending",
      status_detail: null,
      origin_location: null,
      destination_location: null,
      estimated_delivery_at: null,
      delivered_at: null,
      last_checkpoint_at: null,
      last_synced_at: null,
      provider_tracking_id: null,
      is_archived: false,
      created_at: "2026-12-14T10:00:00.000Z",
      updated_at: "2026-12-14T10:00:00.000Z",
    };

    const domain = mapShipmentRowToDomain(row);
    assert.equal(domain.carrierCode, "other");
    assert.equal(domain.carrierName, "Mystery Express");
  });
});

describe("sanitizePostgrestSearch", () => {
  it("removes PostgREST filter delimiters while preserving tracking/city search text", () => {
    assert.equal(sanitizePostgrestSearch("1Z999,status.eq.delivered()"), "1Z999 status.eq.delivered");
    assert.equal(sanitizePostgrestSearch("  Austin%  *TX\\ "), "Austin TX");
  });
});
