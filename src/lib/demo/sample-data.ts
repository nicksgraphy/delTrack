import { getCarrierByCode } from "@/lib/carriers/catalog";
import type { CarrierCode, Shipment, ShipmentStatus, TrackingEvent } from "@/types/shipment";

function hoursAgo(base: Date, hours: number): string {
  return new Date(base.getTime() - hours * 60 * 60 * 1000).toISOString();
}

function hoursFromNow(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 60 * 60 * 1000).toISOString();
}

function makeEvent(
  shipmentId: string,
  index: number,
  status: ShipmentStatus,
  message: string,
  location: string,
  occurredAt: string
): TrackingEvent {
  return {
    id: `${shipmentId}-ev-${index}`,
    shipmentId,
    status,
    message,
    location,
    occurredAt,
  };
}

/**
 * Generates realistic consumer demo shipments covering every major delivery
 * status and multi-city hub route. Always tagged `mode: "demo"` and never
 * mixed with Live Mode PostgreSQL records.
 */
export function createInitialDemoShipments(now = new Date()): Shipment[] {
  const s1Events: TrackingEvent[] = [
    makeEvent("demo-1", 4, "out_for_delivery", "Out for delivery with local courier", "Austin, TX", hoursAgo(now, 2)),
    makeEvent("demo-1", 3, "in_transit", "Departed regional distribution hub", "Dallas, TX", hoursAgo(now, 16)),
    makeEvent("demo-1", 2, "in_transit", "Processed and sorted at air hub", "Memphis, TN", hoursAgo(now, 38)),
    makeEvent("demo-1", 1, "info_received", "Picked up by carrier", "Chicago, IL", hoursAgo(now, 64)),
  ];

  const s2Events: TrackingEvent[] = [
    makeEvent("demo-2", 3, "in_transit", "Arrived at USPS regional facility", "Denver, CO", hoursAgo(now, 5)),
    makeEvent("demo-2", 2, "in_transit", "In transit to next facility", "Salt Lake City, UT", hoursAgo(now, 28)),
    makeEvent("demo-2", 1, "info_received", "Accepted at USPS origin facility", "Portland, OR", hoursAgo(now, 54)),
  ];

  const s3Events: TrackingEvent[] = [
    makeEvent("demo-3", 3, "in_transit", "Departed FedEx superhub", "Memphis, TN", hoursAgo(now, 4)),
    makeEvent("demo-3", 2, "in_transit", "Arrived at FedEx transit hub", "Indianapolis, IN", hoursAgo(now, 22)),
    makeEvent("demo-3", 1, "info_received", "Shipment picked up", "Newark, NJ", hoursAgo(now, 46)),
  ];

  const s4Events: TrackingEvent[] = [
    makeEvent(
      "demo-4",
      3,
      "exception",
      "Clearance delay — severe winter weather at European hub",
      "Leipzig, DE",
      hoursAgo(now, 6)
    ),
    makeEvent("demo-4", 2, "in_transit", "Processed at DHL export facility", "Leipzig, DE", hoursAgo(now, 26)),
    makeEvent("demo-4", 1, "info_received", "Shipment picked up", "Berlin, DE", hoursAgo(now, 48)),
  ];

  const s5Events: TrackingEvent[] = [
    makeEvent("demo-5", 4, "delivered", "Delivered — Left at front porch", "Austin, TX", hoursAgo(now, 20)),
    makeEvent("demo-5", 3, "out_for_delivery", "Out for delivery", "Austin, TX", hoursAgo(now, 26)),
    makeEvent("demo-5", 2, "in_transit", "Departed regional sorting center", "Denver, CO", hoursAgo(now, 52)),
    makeEvent("demo-5", 1, "info_received", "Origin scan", "Seattle, WA", hoursAgo(now, 88)),
  ];

  const s6Events: TrackingEvent[] = [
    makeEvent(
      "demo-6",
      1,
      "info_received",
      "Shipping label created — awaiting carrier pickup",
      "Dallas, TX",
      hoursAgo(now, 3)
    ),
  ];

  const s7Events: TrackingEvent[] = [
    makeEvent("demo-7", 4, "delivered", "Delivered — Signed at reception", "Austin, TX", hoursAgo(now, 192)),
    makeEvent("demo-7", 3, "out_for_delivery", "On FedEx vehicle for delivery", "Austin, TX", hoursAgo(now, 198)),
    makeEvent("demo-7", 2, "in_transit", "Departed FedEx location", "Phoenix, AZ", hoursAgo(now, 224)),
    makeEvent("demo-7", 1, "info_received", "Picked up", "Los Angeles, CA", hoursAgo(now, 250)),
  ];

  const s8Events: TrackingEvent[] = [
    makeEvent("demo-8", 4, "delivered", "Delivered to mailbox", "Austin, TX", hoursAgo(now, 336)),
    makeEvent("demo-8", 3, "in_transit", "Cleared US customs — handed to domestic carrier", "New York, NY", hoursAgo(now, 372)),
    makeEvent("demo-8", 2, "in_transit", "Departed international export hub", "London, UK", hoursAgo(now, 412)),
    makeEvent("demo-8", 1, "info_received", "Item received at post office", "London, UK", hoursAgo(now, 438)),
  ];

  return [
    {
      id: "demo-1",
      trackingNumber: "1Z999AA10123456784",
      carrierCode: "ups",
      carrierName: "UPS",
      title: "Mechanical Keyboard",
      status: "out_for_delivery",
      statusDetail: s1Events[0].message,
      originLocation: "Chicago, IL",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursFromNow(now, 3),
      deliveredAt: null,
      lastCheckpointAt: s1Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 0.25),
      providerTrackingId: null,
      isArchived: false,
      createdAt: hoursAgo(now, 64),
      updatedAt: s1Events[0].occurredAt,
      mode: "demo",
      events: s1Events,
    },
    {
      id: "demo-2",
      trackingNumber: "9400111899223100012348",
      carrierCode: "usps",
      carrierName: "USPS",
      title: "Running Shoes",
      status: "in_transit",
      statusDetail: s2Events[0].message,
      originLocation: "Portland, OR",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursFromNow(now, 44),
      deliveredAt: null,
      lastCheckpointAt: s2Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 1),
      providerTrackingId: null,
      isArchived: false,
      createdAt: hoursAgo(now, 54),
      updatedAt: s2Events[0].occurredAt,
      mode: "demo",
      events: s2Events,
    },
    {
      id: "demo-3",
      trackingNumber: "123456789012",
      carrierCode: "fedex",
      carrierName: "FedEx",
      title: "USB-C Thunderbolt Dock",
      status: "in_transit",
      statusDetail: s3Events[0].message,
      originLocation: "Newark, NJ",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursFromNow(now, 68),
      deliveredAt: null,
      lastCheckpointAt: s3Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 0.5),
      providerTrackingId: null,
      isArchived: false,
      createdAt: hoursAgo(now, 46),
      updatedAt: s3Events[0].occurredAt,
      mode: "demo",
      events: s3Events,
    },
    {
      id: "demo-4",
      trackingNumber: "1234567891",
      carrierCode: "dhl",
      carrierName: "DHL Express",
      title: "Espresso Grinder",
      status: "exception",
      statusDetail: s4Events[0].message,
      originLocation: "Berlin, DE",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursFromNow(now, 96),
      deliveredAt: null,
      lastCheckpointAt: s4Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 1.5),
      providerTrackingId: null,
      isArchived: false,
      createdAt: hoursAgo(now, 48),
      updatedAt: s4Events[0].occurredAt,
      mode: "demo",
      events: s4Events,
    },
    {
      id: "demo-5",
      trackingNumber: "1Z999AA10987654321",
      carrierCode: "ups",
      carrierName: "UPS",
      title: "Ceramic Pour-Over Set",
      status: "delivered",
      statusDetail: s5Events[0].message,
      originLocation: "Seattle, WA",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursAgo(now, 18),
      deliveredAt: s5Events[0].occurredAt,
      lastCheckpointAt: s5Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 18),
      providerTrackingId: null,
      isArchived: false,
      createdAt: hoursAgo(now, 88),
      updatedAt: s5Events[0].occurredAt,
      mode: "demo",
      events: s5Events,
    },
    {
      id: "demo-6",
      trackingNumber: "TBA312456789012",
      carrierCode: "amazon",
      carrierName: "Amazon Logistics",
      title: "Studio Monitor Cable",
      status: "info_received",
      statusDetail: s6Events[0].message,
      originLocation: "Dallas, TX",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursFromNow(now, 30),
      deliveredAt: null,
      lastCheckpointAt: s6Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 2),
      providerTrackingId: null,
      isArchived: false,
      createdAt: hoursAgo(now, 3),
      updatedAt: s6Events[0].occurredAt,
      mode: "demo",
      events: s6Events,
    },
    {
      id: "demo-7",
      trackingNumber: "449044304137821",
      carrierCode: "fedex",
      carrierName: "FedEx",
      title: "Noise-Cancelling Headphones",
      status: "delivered",
      statusDetail: s7Events[0].message,
      originLocation: "Los Angeles, CA",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursAgo(now, 190),
      deliveredAt: s7Events[0].occurredAt,
      lastCheckpointAt: s7Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 190),
      providerTrackingId: null,
      isArchived: true,
      createdAt: hoursAgo(now, 250),
      updatedAt: s7Events[0].occurredAt,
      mode: "demo",
      events: s7Events,
    },
    {
      id: "demo-8",
      trackingNumber: "AB123456785GB",
      carrierCode: "royal_mail",
      carrierName: "Royal Mail",
      title: "Wool Throw Blanket",
      status: "delivered",
      statusDetail: s8Events[0].message,
      originLocation: "London, UK",
      destinationLocation: "Austin, TX",
      estimatedDeliveryAt: hoursAgo(now, 330),
      deliveredAt: s8Events[0].occurredAt,
      lastCheckpointAt: s8Events[0].occurredAt,
      lastSyncedAt: hoursAgo(now, 330),
      providerTrackingId: null,
      isArchived: true,
      createdAt: hoursAgo(now, 438),
      updatedAt: s8Events[0].occurredAt,
      mode: "demo",
      events: s8Events,
    },
  ];
}

const DEMO_ROUTES: readonly { origin: string; hub: string; destination: string }[] = [
  { origin: "Atlanta, GA", hub: "Memphis, TN", destination: "Austin, TX" },
  { origin: "Los Angeles, CA", hub: "Phoenix, AZ", destination: "Austin, TX" },
  { origin: "New York, NY", hub: "Louisville, KY", destination: "Austin, TX" },
  { origin: "Seattle, WA", hub: "Denver, CO", destination: "Austin, TX" },
];

/**
 * Generates a realistic simulated shipment in Demo Mode when the user adds a
 * new tracking number, keeping demo data cleanly decoupled from live APIs.
 */
export function buildSimulatedDemoShipment(input: {
  id: string;
  trackingNumber: string;
  carrierCode: CarrierCode;
  title: string | null;
  now?: Date;
}): Shipment {
  const now = input.now ?? new Date();
  const carrier = getCarrierByCode(input.carrierCode);

  let hash = 0;
  for (let i = 0; i < input.trackingNumber.length; i += 1) {
    hash = (hash * 31 + input.trackingNumber.charCodeAt(i)) >>> 0;
  }

  const route = DEMO_ROUTES[hash % DEMO_ROUTES.length];
  const createdAt = hoursAgo(now, 18);
  const transitAt = hoursAgo(now, 2);

  const events: TrackingEvent[] = [
    makeEvent(
      input.id,
      2,
      "in_transit",
      `Departed ${carrier.shortName} regional sorting hub (simulated)`,
      route.hub,
      transitAt
    ),
    makeEvent(
      input.id,
      1,
      "info_received",
      "Shipping label created and received by carrier (simulated)",
      route.origin,
      createdAt
    ),
  ];

  return {
    id: input.id,
    trackingNumber: input.trackingNumber,
    carrierCode: carrier.code,
    carrierName: carrier.name,
    title: input.title,
    status: "in_transit",
    statusDetail: events[0].message,
    originLocation: route.origin,
    destinationLocation: route.destination,
    estimatedDeliveryAt: hoursFromNow(now, 48),
    deliveredAt: null,
    lastCheckpointAt: transitAt,
    lastSyncedAt: now.toISOString(),
    providerTrackingId: null,
    isArchived: false,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    mode: "demo",
    events,
  };
}

/**
 * Simulates a carrier status check in Demo Mode by advancing active packages
 * one realistic milestone step forward (or refreshing `lastSyncedAt` if already delivered).
 */
export function simulateDemoShipmentRefresh(shipment: Shipment, now = new Date()): Shipment {
  const syncedAt = now.toISOString();
  const destination = shipment.destinationLocation ?? "Austin, TX";

  let nextStatus: ShipmentStatus = shipment.status;
  let nextMessage: string | null = null;
  let nextLocation = destination;

  switch (shipment.status) {
    case "pending":
    case "info_received":
      nextStatus = "in_transit";
      nextMessage = `Arrived at ${shipment.carrierName} transit hub (simulated refresh)`;
      nextLocation = "Dallas, TX";
      break;
    case "in_transit":
    case "exception":
      nextStatus = "out_for_delivery";
      nextMessage = "Out for delivery with local courier (simulated refresh)";
      nextLocation = destination;
      break;
    case "out_for_delivery":
      nextStatus = "delivered";
      nextMessage = "Delivered — Left at front door (simulated refresh)";
      nextLocation = destination;
      break;
    case "delivered":
    case "expired":
      return {
        ...shipment,
        lastSyncedAt: syncedAt,
      };
  }

  const newEvent: TrackingEvent = {
    id: `${shipment.id}-ev-${shipment.events.length + 1}-${now.getTime()}`,
    shipmentId: shipment.id,
    status: nextStatus,
    message: nextMessage ?? "Carrier checkpoint updated",
    location: nextLocation,
    occurredAt: syncedAt,
  };

  return {
    ...shipment,
    status: nextStatus,
    statusDetail: newEvent.message,
    deliveredAt: nextStatus === "delivered" ? syncedAt : shipment.deliveredAt,
    lastCheckpointAt: syncedAt,
    lastSyncedAt: syncedAt,
    updatedAt: syncedAt,
    events: [newEvent, ...shipment.events],
  };
}
