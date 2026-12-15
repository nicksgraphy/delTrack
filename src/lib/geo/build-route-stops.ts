import { resolveLocationCoords } from "@/lib/geo/locations";
import {
  formatCarrierMessage,
  formatCheckpointDate,
  formatCheckpointTime,
  formatLocationName,
  isGenericCountryLocation,
} from "@/lib/format";
import type { RouteMapStop } from "@/components/shipments/shipment-route-map";
import type { Shipment } from "@/types/shipment";

function coordsMatch(a: { lat: number; lng: number }, b: { lat: number; lng: number }): boolean {
  return Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lng - b.lng) < 0.01;
}

/**
 * Converts a shipment's origin, chronological checkpoints, and destination into
 * ordered map stops for the interactive Leaflet route map.
 * Country-only placeholder scans (e.g. "USA, United States") are skipped so the
 * map never drops a misleading geographic-center pin in the middle of the country.
 */
export function buildRouteStopsForShipment(shipment: Shipment): RouteMapStop[] {
  const stops: RouteMapStop[] = [];

  // Process events chronologically (oldest -> newest)
  const chronologicalEvents = [...shipment.events].sort(
    (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt)
  );

  for (const event of chronologicalEvents) {
    // Never plot country-center placeholder pins (e.g. "USA, United States" or "United States")
    if (isGenericCountryLocation(event.location)) {
      continue;
    }

    const formattedLoc = formatLocationName(event.location);
    const coords =
      typeof event.latitude === "number" &&
      Number.isFinite(event.latitude) &&
      typeof event.longitude === "number" &&
      Number.isFinite(event.longitude)
        ? {
            lat: event.latitude,
            lng: event.longitude,
            label: formattedLoc || "Carrier scan",
          }
        : resolveLocationCoords(formattedLoc);
    if (!coords) continue;

    const timestamp = `${formatCheckpointDate(event.occurredAt)} · ${formatCheckpointTime(event.occurredAt)}`;
    const label = formatCarrierMessage(event.message);
    const prev = stops[stops.length - 1];

    if (prev && coordsMatch(prev, coords)) {
      // Update the existing stop with the latest checkpoint info at that same hub
      prev.label = label;
      prev.timestamp = timestamp;
    } else {
      stops.push({
        id: event.id,
        label,
        location: formatLocationName(coords.label) || coords.label,
        lat: coords.lat,
        lng: coords.lng,
        timestamp,
        kind: stops.length === 0 ? "origin" : "transit",
      });
    }
  }

  // Ensure origin location is represented if it is a real city and not yet present
  const formattedOrigin = formatLocationName(shipment.originLocation);
  const originCoords =
    formattedOrigin && !isGenericCountryLocation(formattedOrigin)
      ? resolveLocationCoords(formattedOrigin)
      : null;
  if (originCoords && (stops.length === 0 || !coordsMatch(stops[0], originCoords))) {
    stops.unshift({
      id: `${shipment.id}-origin`,
      label: "Origin",
      location: formattedOrigin || originCoords.label,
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

  // Append destination stop if it is a real city and not already at the current stop
  const formattedDest = formatLocationName(shipment.destinationLocation);
  const destCoords =
    formattedDest && !isGenericCountryLocation(formattedDest)
      ? resolveLocationCoords(formattedDest)
      : null;
  if (destCoords) {
    const lastStop = stops[stops.length - 1];
    if (!lastStop) {
      stops.push({
        id: `${shipment.id}-dest`,
        label: "Destination",
        location: formattedDest || destCoords.label,
        lat: destCoords.lat,
        lng: destCoords.lng,
        kind: "destination",
      });
    } else if (!coordsMatch(lastStop, destCoords)) {
      stops.push({
        id: `${shipment.id}-dest`,
        label: "Final destination",
        location: formattedDest || destCoords.label,
        lat: destCoords.lat,
        lng: destCoords.lng,
        kind: "destination",
      });
    }
  }

  return stops;
}
