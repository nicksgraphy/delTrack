import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createInitialDemoShipments } from "@/lib/demo/sample-data";
import {
  addDemoShipment,
  deleteDemoShipment,
  DuplicateDemoShipmentError,
  filterAndSortShipments,
  refreshDemoShipment,
  updateDemoShipment,
} from "@/lib/demo/demo-store";
import { resolveLocationCoords } from "@/lib/geo/locations";

describe("createInitialDemoShipments", () => {
  it("seeds isolated demo shipments covering all key statuses and mappable hubs", () => {
    const fixedNow = new Date("2026-12-14T16:00:00.000Z");
    const items = createInitialDemoShipments(fixedNow);

    assert.equal(items.length, 8);
    assert.ok(items.every((s) => s.mode === "demo"));
    assert.ok(items.some((s) => s.status === "out_for_delivery"));
    assert.ok(items.some((s) => s.status === "in_transit"));
    assert.ok(items.some((s) => s.status === "delivered" && !s.isArchived));
    assert.ok(items.some((s) => s.status === "delivered" && s.isArchived));
    assert.ok(items.some((s) => s.status === "exception"));
    assert.ok(items.some((s) => s.status === "info_received"));

    // Every seeded shipment has resolvable origin & destination map coordinates
    for (const item of items) {
      assert.ok(resolveLocationCoords(item.originLocation), `Missing coords for ${item.originLocation}`);
      assert.ok(
        resolveLocationCoords(item.destinationLocation),
        `Missing coords for ${item.destinationLocation}`
      );
    }
  });
});

describe("demo-store CRUD & isolation", () => {
  it("adds a new simulated demo shipment with carrier auto-detection and blocks duplicates", () => {
    const now = new Date("2026-12-14T16:00:00.000Z");
    const seed = createInitialDemoShipments(now);

    const { created, shipments } = addDemoShipment(
      seed,
      {
        trackingNumber: "C10999911320231",
        title: "Desk Lamp",
      },
      now
    );

    assert.equal(created.mode, "demo");
    assert.equal(created.carrierCode, "ontrac");
    assert.equal(created.carrierName, "OnTrac");
    assert.equal(created.title, "Desk Lamp");
    assert.equal(created.events.length, 2);
    assert.equal(shipments.length, seed.length + 1);

    assert.throws(
      () =>
        addDemoShipment(
          shipments,
          {
            trackingNumber: "C10999911320231",
            carrierCode: "ontrac",
            title: "Duplicate Lamp",
          },
          now
        ),
      DuplicateDemoShipmentError
    );
  });

  it("archives, restores, refreshes, and deletes demo shipments cleanly", () => {
    const now = new Date("2026-12-14T16:00:00.000Z");
    const seed = createInitialDemoShipments(now);

    const { updated, shipments: afterArchive } = updateDemoShipment(
      seed,
      "demo-1",
      { isArchived: true },
      now
    );
    assert.equal(updated?.isArchived, true);

    const { refreshed, shipments: afterRefresh } = refreshDemoShipment(
      afterArchive,
      "demo-1",
      new Date("2026-12-14T17:00:00.000Z")
    );
    assert.equal(refreshed?.status, "delivered");
    assert.equal(refreshed?.events.length, seed[0].events.length + 1);

    const { deleted, shipments: afterDelete } = deleteDemoShipment(afterRefresh, "demo-1");
    assert.equal(deleted, true);
    assert.equal(afterDelete.length, seed.length - 1);
  });

  it("filters and sorts shipments accurately across search, status, carrier, and archived", () => {
    const now = new Date("2026-12-14T16:00:00.000Z");
    const seed = createInitialDemoShipments(now);

    const activeOnly = filterAndSortShipments(seed, { archived: "false" });
    assert.equal(activeOnly.length, 6);

    const archivedOnly = filterAndSortShipments(seed, { archived: "true" });
    assert.equal(archivedOnly.length, 2);

    const upsSearch = filterAndSortShipments(seed, { archived: "false", search: "keyboard" });
    assert.equal(upsSearch.length, 1);
    assert.equal(upsSearch[0]?.id, "demo-1");

    const etaSorted = filterAndSortShipments(seed, {
      archived: "false",
      status: "in_transit",
      sort: "eta_asc",
    });
    assert.equal(etaSorted.length, 2);
    assert.equal(etaSorted[0]?.id, "demo-2");
    assert.equal(etaSorted[1]?.id, "demo-3");
  });
});
