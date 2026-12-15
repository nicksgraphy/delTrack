"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, MapPin, MapPinned, Route } from "lucide-react";
import { useDelTrackTheme } from "@/context/theme-context";
import { formatLocationName } from "@/lib/format";
import type { ShipmentStatus } from "@/types/shipment";

export interface RouteMapStop {
  id: string;
  label: string;
  location: string;
  lat: number;
  lng: number;
  timestamp?: string;
  kind: "origin" | "transit" | "current" | "destination";
}

export interface ShipmentRouteMapProps {
  stops: RouteMapStop[];
  status: ShipmentStatus;
  originLabel?: string | null;
  currentLabel?: string | null;
  destinationLabel?: string | null;
  heightClassName?: string;
}

const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
// Zoom 11 frames the package's current city clearly (neither zoomed out to country nor street-level)
const CITY_ZOOM = 11;

function getStatusAccentHex(status: ShipmentStatus): string {
  switch (status) {
    case "delivered":
      return "#16a34a";
    case "out_for_delivery":
      return "#f97316";
    case "exception":
      return "#e11d48";
    case "in_transit":
      return "#2563eb";
    default:
      return "#6b7280";
  }
}

function createStopMarkerIcon(kind: RouteMapStop["kind"], accentHex: string, isDark: boolean) {
  const ringBorder = isDark ? "#141418" : "#ffffff";

  if (kind === "current") {
    return L.divIcon({
      className: "dt-map-pin-wrapper",
      html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:28px;height:28px;">
        <span class="dt-map-pulse" style="position:absolute;inset:0;border-radius:9999px;background:${accentHex};opacity:0.34;"></span>
        <span style="position:relative;width:15px;height:15px;border-radius:9999px;background:${accentHex};border:2.5px solid ${ringBorder};box-shadow:0 2px 8px rgba(0,0,0,0.35);"></span>
      </div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  if (kind === "destination") {
    return L.divIcon({
      className: "dt-map-pin-wrapper",
      html: `<div style="width:14px;height:14px;border-radius:4px;background:${isDark ? "#f4f4f6" : "#111113"};border:2px solid ${ringBorder};box-shadow:0 1px 4px rgba(0,0,0,0.28);"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
  }

  if (kind === "origin") {
    return L.divIcon({
      className: "dt-map-pin-wrapper",
      html: `<div style="width:12px;height:12px;border-radius:9999px;background:#fbbf24;border:2px solid ${isDark ? "#141418" : "#111113"};"></div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    });
  }

  return L.divIcon({
    className: "dt-map-pin-wrapper",
    html: `<div style="width:10px;height:10px;border-radius:9999px;background:${isDark ? "#9ca3af" : "#52525b"};border:2px solid ${ringBorder};"></div>`,
    iconSize: [10, 10],
    iconAnchor: [5, 5],
  });
}

export function ShipmentRouteMapInner({
  stops,
  status,
  originLabel,
  currentLabel,
  destinationLabel,
  heightClassName = "h-[260px] sm:h-[290px]",
}: ShipmentRouteMapProps) {
  const { resolvedTheme } = useDelTrackTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const currentMarkerRef = useRef<L.Marker | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const isDark = resolvedTheme === "dark";
  const accentHex = getStatusAccentHex(status);
  const hasStops = stops.length > 0;

  // Initialize Leaflet map once container is mounted
  useEffect(() => {
    const container = containerRef.current;
    if (!hasStops || !container || mapRef.current) return;

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.attribution({ position: "bottomleft", prefix: false }).addTo(map);

    L.tileLayer(OSM_TILES, {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    mapRef.current = map;
    overlayLayerRef.current = L.layerGroup().addTo(map);
    setMapReady(true);

    return () => {
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      currentMarkerRef.current = null;
      setMapReady(false);
    };
  }, [hasStops]);

  // Draw route polylines & stop markers and frame the current city cleanly
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayLayerRef.current;
    if (!map || !group || !mapReady || stops.length === 0) return;

    group.clearLayers();
    currentMarkerRef.current = null;

    const currentIdx = stops.findIndex((s) => s.kind === "current");
    const completedStops =
      currentIdx >= 0 ? stops.slice(0, currentIdx + 1) : stops;
    const remainingStops =
      currentIdx >= 0 && currentIdx < stops.length - 1 ? stops.slice(currentIdx) : [];

    // Completed leg (solid vibrant line)
    if (completedStops.length >= 2) {
      L.polyline(
        completedStops.map((s) => [s.lat, s.lng] as [number, number]),
        {
          color: accentHex,
          weight: 3.25,
          opacity: 0.92,
          lineCap: "round",
          lineJoin: "round",
        }
      ).addTo(group);
    }

    // Remaining leg to destination (crisp dashed line)
    if (remainingStops.length >= 2) {
      L.polyline(
        remainingStops.map((s) => [s.lat, s.lng] as [number, number]),
        {
          color: isDark ? "#71717a" : "#747682",
          weight: 2.25,
          opacity: 0.85,
          dashArray: "6 7",
          lineCap: "round",
        }
      ).addTo(group);
    }

    // Plot markers with mono tooltips
    for (const stop of stops) {
      const marker = L.marker([stop.lat, stop.lng], {
        icon: createStopMarkerIcon(stop.kind, accentHex, isDark),
      }).addTo(group);

      const tooltipHtml = `<div style="font-family:var(--font-mono);font-size:12px;line-height:1.4;">
        <div style="font-weight:600;">${stop.label}</div>
        <div style="opacity:0.78;">${stop.location}${stop.timestamp ? ` · ${stop.timestamp}` : ""}</div>
      </div>`;

      marker.bindTooltip(tooltipHtml, {
        direction: "top",
        offset: [0, -10],
        className: "dt-leaflet-tooltip",
      });

      if (stop.kind === "current") {
        currentMarkerRef.current = marker;
      }
    }

    const currentStop = stops.find((s) => s.kind === "current") ?? stops[stops.length - 1];
    const centerOnCurrentCity = () => {
      map.invalidateSize({ pan: false });
      map.setView([currentStop.lat, currentStop.lng], CITY_ZOOM, { animate: false });
    };

    centerOnCurrentCity();
    const rafId = window.requestAnimationFrame(centerOnCurrentCity);
    const timerId = window.setTimeout(centerOnCurrentCity, 180);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [stops, accentHex, isDark, mapReady]);

  // Smooth animated pan & city-level zoom to the package's current location
  const handleCenterCurrent = () => {
    const map = mapRef.current;
    if (!map || stops.length === 0) return;

    const currentStop = stops.find((s) => s.kind === "current") ?? stops[stops.length - 1];
    map.invalidateSize({ pan: false });
    map.flyTo([currentStop.lat, currentStop.lng], CITY_ZOOM, {
      animate: true,
      duration: 0.65,
      easeLinearity: 0.3,
    });

    if (currentMarkerRef.current) {
      currentMarkerRef.current.openTooltip();
    }
  };

  // Zoom out cleanly to view the full origin -> destination route
  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map || stops.length === 0) return;
    const latLngs = stops.map((s) => [s.lat, s.lng] as [number, number]);
    map.invalidateSize({ pan: false });
    if (latLngs.length === 1) {
      map.flyTo(latLngs[0], CITY_ZOOM, { animate: true, duration: 0.55 });
    } else {
      map.flyToBounds(L.latLngBounds(latLngs), {
        padding: [36, 36],
        maxZoom: CITY_ZOOM,
        animate: true,
        duration: 0.6,
      });
    }
  };

  if (stops.length === 0) {
    return (
      <div className="dt-card flex flex-col items-center justify-center gap-2.5 p-7 text-center">
        <span className="flex size-10 items-center justify-center rounded-[11px] bg-muted text-muted-foreground">
          <MapPin className="size-5" aria-hidden="true" />
        </span>
        <p className="text-[0.92rem] font-semibold text-foreground">Route map unavailable</p>
        <p className="max-w-sm text-[0.82rem] leading-relaxed text-muted-foreground">
          The map will appear here as soon as the carrier records its first facility scan.
        </p>
      </div>
    );
  }

  const resolvedOrigin =
    formatLocationName(originLabel) ?? formatLocationName(stops[0]?.location) ?? "—";
  const resolvedCurrent =
    formatLocationName(currentLabel) ??
    formatLocationName(stops.find((s) => s.kind === "current")?.location) ??
    formatLocationName(stops[stops.length - 1]?.location) ??
    "—";
  const resolvedDestination =
    formatLocationName(destinationLabel) ??
    formatLocationName(stops.find((s) => s.kind === "destination")?.location) ??
    "—";

  return (
    <div className="dt-card overflow-hidden">
      {/* Map Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-7 items-center justify-center rounded-[8px]"
            style={{
              backgroundColor: "var(--icon-brand-bg)",
              color: "var(--icon-brand-fg)",
            }}
          >
            <MapPinned className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[0.88rem] font-semibold text-foreground">
            Live Route Map
          </span>
        </div>

        {/* Clean Icon-Only Map Controls */}
        <div className="dt-segmented">
          {stops.length > 1 && (
            <button
              type="button"
              onClick={handleFitRoute}
              title="View full route"
              aria-label="View full route"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Route className="size-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleCenterCurrent}
            title="Center on current city"
            aria-label="Center on current city"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] bg-primary text-primary-foreground transition-opacity hover:opacity-88"
          >
            <LocateFixed className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Interactive Leaflet Viewport */}
      <div
        data-no-pull-refresh="true"
        className={`dt-map-canvas relative w-full ${heightClassName}`}
      >
        <div ref={containerRef} className="size-full z-0" />
      </div>

      {/* Segmented Route Summary Footer (Uniform Alignment, Current Highlighted) */}
      <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-background/40">
        <div className="px-3.5 py-3">
          <span className="flex h-4 items-center gap-1.5 text-[0.75rem] leading-none font-medium text-muted-foreground">
            Origin
          </span>
          <span
            className="mt-1.5 block truncate text-[0.84rem] leading-snug font-semibold text-foreground"
            title={resolvedOrigin}
          >
            {resolvedOrigin}
          </span>
        </div>

        <div
          className="relative px-3.5 py-3"
          style={{ backgroundColor: "var(--icon-brand-bg)" }}
        >
          <span
            className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
            style={{ backgroundColor: "var(--brand-solid)" }}
            aria-hidden="true"
          />
          <span
            className="flex h-4 items-center gap-1.5 text-[0.75rem] leading-none font-bold"
            style={{ color: "var(--icon-brand-fg)" }}
          >
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: accentHex }}
              aria-hidden="true"
            />
            <span>Current</span>
          </span>
          <span
            className="mt-1.5 block truncate text-[0.84rem] leading-snug font-bold text-foreground"
            title={resolvedCurrent}
          >
            {resolvedCurrent}
          </span>
        </div>

        <div className="px-3.5 py-3">
          <span className="flex h-4 items-center gap-1.5 text-[0.75rem] leading-none font-medium text-muted-foreground">
            Destination
          </span>
          <span
            className="mt-1.5 block truncate text-[0.84rem] leading-snug font-semibold text-foreground"
            title={resolvedDestination}
          >
            {resolvedDestination}
          </span>
        </div>
      </div>
    </div>
  );
}
