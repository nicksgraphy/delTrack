export const SHIPMENT_STATUSES = [
  "pending",
  "info_received",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "exception",
  "expired",
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const TRACKING_MODES = ["demo", "live"] as const;
export type TrackingMode = (typeof TRACKING_MODES)[number];

export const CARRIER_CODES = [
  "ups",
  "usps",
  "fedex",
  "dhl",
  "amazon",
  "ontrac",
  "lasership",
  "canada_post",
  "royal_mail",
  "other",
] as const;

export type CarrierCode = (typeof CARRIER_CODES)[number];

export const SHIPMENT_SORT_OPTIONS = [
  "coming_soon",
  "updated_desc",
  "eta_asc",
  "created_desc",
] as const;

export type ShipmentSortOption = (typeof SHIPMENT_SORT_OPTIONS)[number];

export const SHIPMENT_STATUS_PRIORITY: Record<ShipmentStatus, number> = {
  out_for_delivery: 0,
  in_transit: 1,
  exception: 2,
  info_received: 3,
  pending: 4,
  delivered: 5,
  expired: 6,
};

export function compareShipmentsByComingSoon(a: Shipment, b: Shipment): number {
  const rankDiff = SHIPMENT_STATUS_PRIORITY[a.status] - SHIPMENT_STATUS_PRIORITY[b.status];
  if (rankDiff !== 0) return rankDiff;

  // Within delivered/expired, show most recent first
  if (a.status === "delivered" || a.status === "expired") {
    const aTime = Date.parse(a.deliveredAt ?? a.updatedAt);
    const bTime = Date.parse(b.deliveredAt ?? b.updatedAt);
    return bTime - aTime;
  }

  // Within active statuses, show soonest ETA first, then most recently updated
  const aEta = a.estimatedDeliveryAt ? Date.parse(a.estimatedDeliveryAt) : Number.POSITIVE_INFINITY;
  const bEta = b.estimatedDeliveryAt ? Date.parse(b.estimatedDeliveryAt) : Number.POSITIVE_INFINITY;
  if (aEta !== bEta) return aEta - bEta;

  return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
}

export interface CarrierDefinition {
  code: CarrierCode;
  name: string;
  shortName: string;
  trackingUrlTemplate: string | null;
  supportsAutoDetect: boolean;
  formatHint: string;
  exampleTrackingNumber: string;
}

export type CarrierDetectionConfidence = "high" | "medium" | "low";

export interface CarrierDetectionCandidate {
  carrierCode: CarrierCode;
  carrierName: string;
  confidence: CarrierDetectionConfidence;
  reason: string;
}

export interface CarrierDetectionResult {
  normalizedTrackingNumber: string;
  detected: CarrierDetectionCandidate | null;
  candidates: CarrierDetectionCandidate[];
}

export interface TrackingEvent {
  id: string;
  shipmentId: string;
  status: ShipmentStatus;
  message: string;
  location: string | null;
  occurredAt: string;
  externalEventHash?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Shipment {
  id: string;
  trackingNumber: string;
  carrierCode: CarrierCode;
  carrierName: string;
  title: string | null;
  status: ShipmentStatus;
  statusDetail: string | null;
  originLocation: string | null;
  destinationLocation: string | null;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  lastCheckpointAt: string | null;
  lastSyncedAt: string | null;
  providerTrackingId: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  mode: TrackingMode;
  events: TrackingEvent[];
}

export interface ShipmentSummaryCounts {
  total: number;
  active: number;
  pending: number;
  infoReceived: number;
  inTransit: number;
  outForDelivery: number;
  delivered: number;
  exception: number;
  expired: number;
}

export interface ShipmentStatusMeta {
  label: string;
  shortLabel: string;
  progressStep: number; // 0..4
  tone: "transit" | "ofd" | "delivered" | "exception" | "pending";
  bgVar: string;
  borderVar: string;
  titleVar: string;
  subVar: string;
  dotVar: string;
}

export const SHIPMENT_STATUS_META: Record<ShipmentStatus, ShipmentStatusMeta> = {
  pending: {
    label: "Pending",
    shortLabel: "Pending",
    progressStep: 0,
    tone: "pending",
    bgVar: "var(--tint-pending-bg)",
    borderVar: "var(--tint-pending-border)",
    titleVar: "var(--tint-pending-title)",
    subVar: "var(--tint-pending-sub)",
    dotVar: "var(--tint-pending-dot)",
  },
  info_received: {
    label: "Info Received",
    shortLabel: "Label Created",
    progressStep: 1,
    tone: "pending",
    bgVar: "var(--tint-pending-bg)",
    borderVar: "var(--tint-pending-border)",
    titleVar: "var(--tint-pending-title)",
    subVar: "var(--tint-pending-sub)",
    dotVar: "var(--tint-pending-dot)",
  },
  in_transit: {
    label: "In Transit",
    shortLabel: "Transit",
    progressStep: 2,
    tone: "transit",
    bgVar: "var(--tint-transit-bg)",
    borderVar: "var(--tint-transit-border)",
    titleVar: "var(--tint-transit-title)",
    subVar: "var(--tint-transit-sub)",
    dotVar: "var(--tint-transit-dot)",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    shortLabel: "Out",
    progressStep: 3,
    tone: "ofd",
    bgVar: "var(--tint-ofd-bg)",
    borderVar: "var(--tint-ofd-border)",
    titleVar: "var(--tint-ofd-title)",
    subVar: "var(--tint-ofd-sub)",
    dotVar: "var(--tint-ofd-dot)",
  },
  delivered: {
    label: "Delivered",
    shortLabel: "Delivered",
    progressStep: 4,
    tone: "delivered",
    bgVar: "var(--tint-delivered-bg)",
    borderVar: "var(--tint-delivered-border)",
    titleVar: "var(--tint-delivered-title)",
    subVar: "var(--tint-delivered-sub)",
    dotVar: "var(--tint-delivered-dot)",
  },
  exception: {
    label: "Exception",
    shortLabel: "Delay",
    progressStep: 2,
    tone: "exception",
    bgVar: "var(--tint-exception-bg)",
    borderVar: "var(--tint-exception-border)",
    titleVar: "var(--tint-exception-title)",
    subVar: "var(--tint-exception-sub)",
    dotVar: "var(--tint-exception-dot)",
  },
  expired: {
    label: "Expired",
    shortLabel: "Expired",
    progressStep: 0,
    tone: "pending",
    bgVar: "var(--tint-pending-bg)",
    borderVar: "var(--tint-pending-border)",
    titleVar: "var(--tint-pending-title)",
    subVar: "var(--tint-pending-sub)",
    dotVar: "var(--tint-pending-dot)",
  },
};

export function computeShipmentCounts(
  shipments: readonly Pick<Shipment, "status" | "isArchived">[]
): ShipmentSummaryCounts {
  const counts: ShipmentSummaryCounts = {
    total: shipments.length,
    active: 0,
    pending: 0,
    infoReceived: 0,
    inTransit: 0,
    outForDelivery: 0,
    delivered: 0,
    exception: 0,
    expired: 0,
  };

  for (const shipment of shipments) {
    if (!shipment.isArchived) {
      counts.active += 1;
    }

    switch (shipment.status) {
      case "pending":
        counts.pending += 1;
        break;
      case "info_received":
        counts.infoReceived += 1;
        break;
      case "in_transit":
        counts.inTransit += 1;
        break;
      case "out_for_delivery":
        counts.outForDelivery += 1;
        break;
      case "delivered":
        counts.delivered += 1;
        break;
      case "exception":
        counts.exception += 1;
        break;
      case "expired":
        counts.expired += 1;
        break;
    }
  }

  return counts;
}
