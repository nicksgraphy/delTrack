import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createShipmentSchema,
  formatZodFieldErrors,
  shipmentQuerySchema,
  updateShipmentSchema,
} from "@/lib/validation/shipment-schema";
import { computeShipmentCounts } from "@/types/shipment";

describe("createShipmentSchema", () => {
  it("normalizes valid tracking numbers and optional titles", () => {
    const parsed = createShipmentSchema.parse({
      trackingNumber: " 1z 999aa1-0123-4567-84 ",
      carrierCode: "ups",
      title: "  Mechanical Keyboard  ",
    });

    assert.equal(parsed.trackingNumber, "1Z999AA10123456784");
    assert.equal(parsed.carrierCode, "ups");
    assert.equal(parsed.title, "Mechanical Keyboard");
  });

  it("coerces blank optional title to null", () => {
    const parsed = createShipmentSchema.parse({
      trackingNumber: "TBA312456789012",
      title: "   ",
    });

    assert.equal(parsed.title, null);
    assert.equal(parsed.carrierCode, undefined);
  });

  it("rejects empty, too-short, too-long, and illegal-character tracking numbers", () => {
    const empty = createShipmentSchema.safeParse({ trackingNumber: "   " });
    assert.equal(empty.success, false);

    const tooShort = createShipmentSchema.safeParse({ trackingNumber: "12345" });
    assert.equal(tooShort.success, false);

    const illegal = createShipmentSchema.safeParse({ trackingNumber: "1Z999<script>" });
    assert.equal(illegal.success, false);
    if (!illegal.success) {
      const errors = formatZodFieldErrors(illegal.error);
      assert.ok(errors.trackingNumber?.includes("letters, numbers"));
    }

    const tooLong = createShipmentSchema.safeParse({ trackingNumber: "A".repeat(41) });
    assert.equal(tooLong.success, false);
  });

  it("rejects titles longer than 80 characters", () => {
    const res = createShipmentSchema.safeParse({
      trackingNumber: "1Z999AA10123456784",
      title: "X".repeat(81),
    });
    assert.equal(res.success, false);
  });
});

describe("updateShipmentSchema", () => {
  it("requires at least one field to update", () => {
    const empty = updateShipmentSchema.safeParse({});
    assert.equal(empty.success, false);

    const validArchive = updateShipmentSchema.safeParse({ isArchived: true });
    assert.equal(validArchive.success, true);

    const clearTitle = updateShipmentSchema.parse({ title: "" });
    assert.equal(clearTitle.title, null);
  });

  it("supports editing carrierCode and destinationLocation", () => {
    const parsed = updateShipmentSchema.parse({
      title: "  Gap Jacket  ",
      carrierCode: "fedex",
      destinationLocation: "  Austin, TX  ",
    });

    assert.equal(parsed.title, "Gap Jacket");
    assert.equal(parsed.carrierCode, "fedex");
    assert.equal(parsed.destinationLocation, "Austin, TX");

    const clearedDest = updateShipmentSchema.parse({
      destinationLocation: "   ",
    });
    assert.equal(clearedDest.destinationLocation, null);
  });
});

describe("shipmentQuerySchema", () => {
  it("applies clean defaults when optional filters are omitted", () => {
    const parsed = shipmentQuerySchema.parse({});
    assert.deepEqual(parsed, {
      search: "",
      status: "all",
      carrier: "all",
      archived: "false",
      sort: "updated_desc",
    });
  });
});

describe("computeShipmentCounts", () => {
  it("computes accurate status and active counts", () => {
    const counts = computeShipmentCounts([
      { status: "in_transit", isArchived: false },
      { status: "out_for_delivery", isArchived: false },
      { status: "delivered", isArchived: false },
      { status: "delivered", isArchived: true },
      { status: "exception", isArchived: false },
    ]);

    assert.equal(counts.total, 5);
    assert.equal(counts.active, 4);
    assert.equal(counts.inTransit, 1);
    assert.equal(counts.outForDelivery, 1);
    assert.equal(counts.delivered, 2);
    assert.equal(counts.exception, 1);
  });
});
