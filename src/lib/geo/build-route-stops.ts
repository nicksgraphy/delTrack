import { resolveLocationCoords } from "@/lib/geo/locations";
import { formatCheckpointDate, formatCheckpointTime } from "@/lib/format";
import type { RouteMapStop } from "@/components/shipments/shipment-route-map";
import type { Shipment } from "@/types/shipment";

function coordsMatch(a: { lat: number; lng: number }, b: { lat: number; lng: number }): boolean {
  return Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lng - b.lng) < 0.01;
}

const GENERIC_COUNTRY_LOCATIONS = new Set([
  "united states",
  "usa",
  "us",
  "united states of america",
  "canada",
  "united kingdom",
  "uk",
  "germany",
  "china",
]);

function isGenericCountryOnly(location: string | null | undefined): boolean {
  if (!location) return false;
  return GENERIC_COUNTRY_LOCATIONS.has(location.trim().toLowerCase());
}

/**
 * Converts a shipment's origin, chronological checkpoints, and destination into
 * ordered map stops for the interactive Leaflet route map.
 */
export function buildRouteStopsForShipment(shipment: Shipment): RouteMapStop[] {
  const stops: RouteMapStop[] = [];

  // Process events chronologically (oldest -> newest)
  const chronologicalEvents = [...shipment.events].sort(
    (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt)
  );

  const hasSpecificCityScans = chronologicalEvents.some(
    (ev) => ev.location && !isGenericCountryOnly(ev.location)
  );

  for (const event of chronologicalEvents) {
    // Skip country-center placeholder pins (e.g. "United States" on label creation)
    // when real city-level facility scans exist so the route line stays physically accurate.
    if (hasSpecificCityScans && isGenericCountryOnly(event.location)) {
      continue;
    }

    const coords =
      typeof event.latitude === "number" &&
      Number.isFinite(event.latitude) &&
      typeof event.longitude === "number" &&
      Number.isFinite(event.longitude)
        ? {
            lat: event.latitude,
            lng: event.longitude,
            label: event.location?.trim() || "Carrier scan",
          }
        : resolveLocationCoords(event.location);
    if (!coords) continue;

    const timestamp = `${formatCheckpointDate(event.occurredAt)} · ${formatCheckpointTime(event.occurredAt)}`;
    const prev = stops[stops.length - 1];

    if (prev && coordsMatch(prev, coords)) {
      // Update the existing stop with the latest checkpoint info at that same hub
      prev.label = event.message;
      prev.timestamp = timestamp;
    } else {
      stops.push({
        id: event.id,
        label: event.message,
        location: coords.label,
        lat: coords.lat,
        lng: coords.lng,
        timestamp,
        kind: stops.length === 0 ? "origin" : "transit",
      });
    }
  }

  // Ensure origin location is represented if no early event had coordinates
  const originCoords =
    hasSpecificCityScans && isGenericCountryOnly(shipment.originLocation)
      ? null
      : resolveLocationCoords(shipment.originLocation);
  if (originCoords && (stops.length === 0 || !coordsMatch(stops[0], originCoords))) {
    stops.unshift({
      id: `${shipment.id}-origin`,
      label: "Origin",
      location: originCoords.label,
      lat: originCoords.lat,
      lng: originCoords.lng,
      kind: "origin",
    });
  }

  // Mark the latest reached stop as "current"
  if (stops.length > 0) {
    stops[0].kind = stops.length === 1 ? "current" : "origin";
    if (stops.length > 1) {
      for (let i = 1; i < stops.length - 1; i += 1) {
        stops[i].kind = "transit";
      }
      stops[stops.length - 1].kind = "current";
    }
  }

  // Append destination stop if not already at the destination coordinates
  const destCoords =
    hasSpecificCityScans && isGenericCountryOnly(shipment.destinationLocation)
      ? null
      : resolveLocationCoords(shipment.destinationLocation);
  if (destCoords) {
    const lastStop = stops[stops.length - 1];
    if (!lastStop) {
      stops.push({
        id: `${shipment.id}-dest`,
        label: "Destination",
        location: destCoords.label,
        lat: destCoords.lat,
        lng: destCoords.lng,
        kind: "destination",
      });
    } else if (!coordsMatch(lastStop, destCoords)) {
      stops.push({
        id: `${shipment.id}-dest`,
        label: "Final destination",
        location: destCoords.label,
        lat: destCoords.lat,
        lng: destCoords.lng,
        kind: "destination",
      });
    }
  }

  return stops;
}
