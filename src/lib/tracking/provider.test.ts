import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildEventHash,
  normalizeExternalStatus,
} from "@/lib/tracking/provider";
import { NoopTrackingProvider } from "@/lib/tracking/adapters/none-provider";
import { mapAfterShipTrackingPayload } from "@/lib/tracking/adapters/aftership-provider";
import { mapGenericTrackingPayload } from "@/lib/tracking/adapters/generic-http-provider";

describe("normalizeExternalStatus", () => {
  it("normalizes common carrier aggregator status strings", () => {
    assert.equal(normalizeExternalStatus("InfoReceived"), "info_received");
    assert.equal(normalizeExternalStatus("pre_transit"), "info_received");
    assert.equal(normalizeExternalStatus("InTransit"), "in_transit");
    assert.equal(normalizeExternalStatus("OutForDelivery"), "out_for_delivery");
    assert.equal(normalizeExternalStatus("Delivered"), "delivered");
    assert.equal(normalizeExternalStatus("AttemptFail"), "exception");
    assert.equal(normalizeExternalStatus("Exception"), "exception");
    assert.equal(normalizeExternalStatus("Expired"), "expired");
    assert.equal(normalizeExternalStatus("unknown_state"), "pending");
    assert.equal(normalizeExternalStatus(null), "pending");
  });
});

describe("buildEventHash", () => {
  it("is deterministic and insensitive to casing/whitespace differences", () => {
    const a = buildEventHash({
      occurredAt: "2026-12-14T14:00:00.000Z",
      status: "in_transit",
      message: "Departed facility",
      location: "Dallas, TX",
    });
    const b = buildEventHash({
      occurredAt: " 2026-12-14T14:00:00.000Z ",
      status: "in_transit",
      message: "  DEPARTED FACILITY ",
      location: " dallas, tx ",
    });
    const c = buildEventHash({
      occurredAt: "2026-12-14T15:00:00.000Z",
      status: "in_transit",
      message: "Departed facility",
      location: "Dallas, TX",
    });

    assert.equal(a, b);
    assert.notEqual(a, c);
  });
});

describe("NoopTrackingProvider", () => {
  it("reports unconfigured and returns null snapshots safely", async () => {
    const provider = new NoopTrackingProvider();
    assert.equal(provider.isConfigured(), false);
    assert.equal(
      await provider.registerAndFetch({ trackingNumber: "1Z999AA10123456784", carrierCode: "ups" }),
      null
    );
    assert.equal(
      await provider.fetchTracking({ trackingNumber: "1Z999AA10123456784", carrierCode: "ups" }),
      null
    );
  });
});

describe("mapAfterShipTrackingPayload", () => {
  it("normalizes AfterShip tracking payload and sorts checkpoints newest first", () => {
    const snapshot = mapAfterShipTrackingPayload(
      {
        id: "as_trk_01",
        tag: "OutForDelivery",
        subtag_message: "Out for delivery",
        origin_city: "Chicago",
        origin_state: "IL",
        destination_city: "Austin",
        destination_state: "TX",
        expected_delivery: "2026-12-14T23:00:00Z",
        checkpoints: [
          {
            tag: "InTransit",
            message: "Arrived at Dallas Hub",
            city: "Dallas",
            state: "TX",
            checkpoint_date: "2026-12-13T16:40:00Z",
          },
          {
            tag: "OutForDelivery",
            message: "Out for delivery",
            location: "Austin, TX",
            checkpoint_date: "2026-12-14T14:15:00Z",
          },
        ],
      },
      "2026-12-14T15:00:00.000Z"
    );

    assert.equal(snapshot.providerName, "aftership");
    assert.equal(snapshot.status, "out_for_delivery");
    assert.equal(snapshot.originLocation, "Chicago, IL");
    assert.equal(snapshot.destinationLocation, "Austin, TX");
    assert.equal(snapshot.events.length, 2);
    assert.equal(snapshot.events[0]?.location, "Austin, TX");
    assert.equal(snapshot.events[1]?.location, "Dallas, TX");
  });
});

describe("mapGenericTrackingPayload", () => {
  it("normalizes generic HTTP tracking payloads cleanly", () => {
    const snapshot = mapGenericTrackingPayload(
      {
        id: "gen_99",
        status: "delivered",
        originLocation: "Portland, OR",
        destinationLocation: "Austin, TX",
        events: [
          {
            status: "delivered",
            message: "Left at front porch",
            location: "Austin, TX",
            timestamp: "2026-12-12T18:20:00Z",
          },
        ],
      },
      "2026-12-14T15:00:00.000Z"
    );

    assert.equal(snapshot.providerName, "generic_http");
    assert.equal(snapshot.status, "delivered");
    assert.equal(snapshot.deliveredAt, "2026-12-12T18:20:00.000Z");
    assert.equal(snapshot.events.length, 1);
    assert.ok(snapshot.events[0]?.externalEventHash.length === 16);
  });
});
