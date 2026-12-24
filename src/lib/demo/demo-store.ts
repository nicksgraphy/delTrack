import { getCarrierByCode } from "@/lib/carriers/catalog";
import { detectCarrier } from "@/lib/carriers/detect";
import {
  buildSimulatedDemoShipment,
  createInitialDemoShipments,
  simulateDemoShipmentRefresh,
} from "@/lib/demo/sample-data";
import type {
  ParsedCreateShipmentInput,
  ParsedUpdateShipmentInput,
  ShipmentQueryInput,
} from "@/lib/validation/shipment-schema";
import {
  compareShipmentsByComingSoon,
  type CarrierCode,
  type Shipment,
} from "@/types/shipment";

export const DEMO_STORAGE_KEY = "deltrack-demo-shipments-v1";

export class DuplicateDemoShipmentError extends Error {
  constructor(trackingNumber: string, carrierName: string) {
    super(`Shipment ${trackingNumber} (${carrierName}) already exists in Demo Mode.`);
    this.name = "DuplicateDemoShipmentError";
  }
}

export function filterAndSortShipments(
  shipments: readonly Shipment[],
  query: Partial<ShipmentQueryInput> = {}
): Shipment[] {
  const archivedFilter = query.archived ?? "false";
  const statusFilter = query.status ?? "all";
  const carrierFilter = query.carrier ?? "all";
  const searchTerm = (query.search ?? "").trim().toLowerCase();
  const sort = query.sort ?? "coming_soon";

  const filtered = shipments.filter((shipment) => {
    if (archivedFilter === "false" && shipment.isArchived) return false;
    if (archivedFilter === "true" && !shipment.isArchived) return false;

    if (statusFilter !== "all" && shipment.status !== statusFilter) return false;
    if (carrierFilter !== "all" && shipment.carrierCode !== carrierFilter) return false;

    if (searchTerm.length > 0) {
      const haystack = [
        shipment.trackingNumber,
        shipment.title ?? "",
        shipment.carrierName,
        shipment.carrierCode,
        shipment.originLocation ?? "",
        shipment.destinationLocation ?? "",
        shipment.statusDetail ?? "",
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(searchTerm)) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sort === "coming_soon") {
      return compareShipmentsByComingSoon(a, b);
    }

    if (sort === "eta_asc") {
      const aEta = a.estimatedDeliveryAt ? Date.parse(a.estimatedDeliveryAt) : Number.POSITIVE_INFINITY;
      const bEta = b.estimatedDeliveryAt ? Date.parse(b.estimatedDeliveryAt) : Number.POSITIVE_INFINITY;
      if (aEta !== bEta) return aEta - bEta;
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    }

    if (sort === "created_desc") {
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }

    return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
  });
}

export function addDemoShipment(
  existing: readonly Shipment[],
  input: ParsedCreateShipmentInput,
  now = new Date()
): { created: Shipment; shipments: Shipment[] } {
  const detected = detectCarrier(input.trackingNumber);
  const carrierCode: CarrierCode = input.carrierCode ?? detected.detected?.carrierCode ?? "other";
  const carrier = getCarrierByCode(carrierCode);

  const duplicate = existing.find(
    (s) =>
      s.trackingNumber.toUpperCase() === input.trackingNumber.toUpperCase() &&
      s.carrierCode === carrierCode
  );
  if (duplicate) {
    throw new DuplicateDemoShipmentError(input.trackingNumber, carrier.name);
  }

  const uniqueId = `demo-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const created = buildSimulatedDemoShipment({
    id: uniqueId,
    trackingNumber: input.trackingNumber,
    carrierCode,
    title: input.title,
    now,
  });

  return {
    created,
    shipments: [created, ...existing],
  };
}

export function updateDemoShipment(
  existing: readonly Shipment[],
  id: string,
  patch: ParsedUpdateShipmentInput,
  now = new Date()
): { updated: Shipment | null; shipments: Shipment[] } {
  let updated: Shipment | null = null;
  const updatedAt = now.toISOString();

  const shipments = existing.map((shipment) => {
    if (shipment.id !== id) return shipment;
    updated = {
      ...shipment,
      title: patch.title !== undefined ? patch.title : shipment.title,
      isArchived: patch.isArchived !== undefined ? patch.isArchived : shipment.isArchived,
      updatedAt,
    };
    return updated;
  });

  return { updated, shipments };
}

export function deleteDemoShipment(
  existing: readonly Shipment[],
  id: string
): { deleted: boolean; shipments: Shipment[] } {
  const shipments = existing.filter((s) => s.id !== id);
  return {
    deleted: shipments.length !== existing.length,
    shipments,
  };
}

export function refreshDemoShipment(
  existing: readonly Shipment[],
  id: string,
  now = new Date()
): { refreshed: Shipment | null; shipments: Shipment[] } {
  let refreshed: Shipment | null = null;

  const shipments = existing.map((shipment) => {
    if (shipment.id !== id) return shipment;
    refreshed = simulateDemoShipmentRefresh(shipment, now);
    return refreshed;
  });

  return { refreshed, shipments };
}

export function loadDemoShipmentsFromStorage(): Shipment[] {
  if (typeof window === "undefined") {
    return createInitialDemoShipments();
  }

  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDemoShipments();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("Invalid demo store payload");
    }

    // Enforce demo mode isolation tag on every loaded item
    return (parsed as Shipment[]).map((item) => ({
      ...item,
      mode: "demo",
      events: Array.isArray(item.events) ? item.events : [],
    }));
  } catch {
    const seeded = createInitialDemoShipments();
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // Ignore quota errors in restricted private browsing modes
    }
    return seeded;
  }
}

export function saveDemoShipmentsToStorage(shipments: readonly Shipment[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(shipments));
  } catch {
    // Ignore quota errors
  }
}

export function resetDemoShipmentsStorage(now = new Date()): Shipment[] {
  const seeded = createInitialDemoShipments(now);
  saveDemoShipmentsToStorage(seeded);
  return seeded;
}
