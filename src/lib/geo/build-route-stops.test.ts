import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createInitialDemoShipments } from "@/lib/demo/sample-data";
import { buildRouteStopsForShipment } from "@/lib/geo/build-route-stops";

describe("buildRouteStopsForShipment", () => {
  it("builds ordered origin -> transit -> current -> destination stops for in-transit packages", () => {
    const demoShipments = createInitialDemoShipments(new Date("2026-12-14T16:00:00.000Z"));
    const inTransit = demoShipments.find((s) => s.id === "demo-2");
    assert.ok(inTransit);

    const stops = buildRouteStopsForShipment(inTransit);
    assert.equal(stops.length, 4);
    assert.equal(stops[0]?.kind, "origin");
    assert.equal(stops[0]?.location, "Portland, OR");
    assert.equal(stops[1]?.kind, "transit");
    assert.equal(stops[2]?.kind, "current");
    assert.equal(stops[2]?.location, "Denver, CO");
    assert.equal(stops[3]?.kind, "destination");
    assert.equal(stops[3]?.location, "Austin, TX");
  });

  it("does not duplicate destination when package is already in destination city", () => {
    const demoShipments = createInitialDemoShipments(new Date("2026-12-14T16:00:00.000Z"));
    const outForDelivery = demoShipments.find((s) => s.id === "demo-1");
    assert.ok(outForDelivery);

    const stops = buildRouteStopsForShipment(outForDelivery);
    assert.equal(stops.length, 4);
    assert.equal(stops[stops.length - 1]?.kind, "current");
    assert.equal(stops[stops.length - 1]?.location, "Austin, TX");
  });
});
