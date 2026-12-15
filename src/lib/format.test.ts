import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatCarrierMessage,
  formatCheckpointDate,
  formatCheckpointLocation,
  formatLocationName,
  getCurrentPackageLocation,
  getDestinationPackageLocation,
  getOriginPackageLocation,
  isGenericCountryLocation,
} from "@/lib/format";
import type { Shipment } from "@/types/shipment";

function makeShipment(overrides: Partial<Shipment>): Shipment {
  return {
    id: "ship-1",
    trackingNumber: "1Z87717EYN22217758",
    carrierCode: "ups",
    carrierName: "UPS",
    title: "Test Package",
    status: "in_transit",
    statusDetail: "In transit",
    originLocation: null,
    destinationLocation: null,
    estimatedDeliveryAt: null,
    deliveredAt: null,
    lastCheckpointAt: null,
    lastSyncedAt: null,
    providerTrackingId: null,
    isArchived: false,
    createdAt: "2026-12-10T10:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
    mode: "live",
    events: [],
    ...overrides,
  };
}

describe("formatLocationName", () => {
  it("converts ALL-CAPS carrier cities to formal Title Case while keeping state codes", () => {
    assert.equal(formatLocationName("MARYLAND HEIGHTS, MO"), "Maryland Heights, MO");
    assert.equal(
      formatLocationName("MARYLAND HEIGHTS, MO, US, United States"),
      "Maryland Heights, MO"
    );
    assert.equal(formatLocationName("ST. LOUIS, MO"), "St. Louis, MO");
    assert.equal(formatLocationName("WINSTON-SALEM, NC"), "Winston-Salem, NC");
    assert.equal(formatLocationName("MCALLEN, TX"), "McAllen, TX");
    assert.equal(formatLocationName("O'FALLON, MO"), "O'Fallon, MO");
  });

  it("strips trailing ZIP codes and collapses duplicated country names", () => {
    assert.equal(formatLocationName("Flower Mound, TX, 75028"), "Flower Mound, TX");
    assert.equal(formatLocationName("Earth City, MO, United States"), "Earth City, MO");
    assert.equal(formatLocationName("USA, United States"), "United States");
    assert.equal(formatLocationName("US, United States"), "United States");
    assert.equal(formatLocationName("USA"), "United States");
  });

  it("preserves international city and country abbreviations", () => {
    assert.equal(formatLocationName("Dover, UK"), "Dover, UK");
    assert.equal(formatLocationName("Brussels, BE"), "Brussels, BE");
    assert.equal(formatLocationName("Amsterdam, NL"), "Amsterdam, NL");
  });
});

describe("isGenericCountryLocation", () => {
  it("detects single and duplicated country-only strings", () => {
    assert.equal(isGenericCountryLocation("USA, United States"), true);
    assert.equal(isGenericCountryLocation("United States"), true);
    assert.equal(isGenericCountryLocation("US"), true);
    assert.equal(isGenericCountryLocation("Flower Mound, TX"), false);
    assert.equal(isGenericCountryLocation("Maryland Heights, MO"), false);
  });
});

describe("formatCarrierMessage", () => {
  it("normalizes ALL-CAPS carrier messages while preserving carrier acronyms and mixed case", () => {
    assert.equal(formatCarrierMessage("DELIVERED"), "Delivered");
    assert.equal(formatCarrierMessage("OUT FOR DELIVERY TODAY"), "Out for delivery today");
    assert.equal(formatCarrierMessage("ARRIVED AT UPS FACILITY"), "Arrived at UPS facility");
    assert.equal(
      formatCarrierMessage("Processing at UPS Facility"),
      "Processing at UPS Facility"
    );
  });
});

describe("package location resolvers", () => {
  it("skips USA, United States manifest scans when real city scans exist", () => {
    const shipment = makeShipment({
      originLocation: "USA, United States",
      destinationLocation: "MARYLAND HEIGHTS, MO",
      events: [
        {
          id: "ev-2",
          shipmentId: "ship-1",
          status: "info_received",
          message: "Shipping Label Created",
          location: "Flower Mound, TX",
          occurredAt: "2026-12-14T18:00:00.000Z",
          externalEventHash: "h2",
        },
        {
          id: "ev-1",
          shipmentId: "ship-1",
          status: "info_received",
          message: "Shipment Manifest Received",
          location: "USA, United States",
          occurredAt: "2026-12-14T12:00:00.000Z",
          externalEventHash: "h1",
        },
      ],
    });

    assert.equal(getOriginPackageLocation(shipment), "Flower Mound, TX");
    assert.equal(getCurrentPackageLocation(shipment), "Flower Mound, TX");
    assert.equal(getDestinationPackageLocation(shipment), "Maryland Heights, MO");
    assert.equal(
      formatCheckpointLocation("USA, United States"),
      "United States (city not provided)"
    );
  });

  it("formats checkpoint dates cleanly without all-caps", () => {
    const label = formatCheckpointDate("2026-12-15T15:00:00.000Z");
    assert.equal(label, label === label.toUpperCase() ? "FAIL" : label);
  });
});
