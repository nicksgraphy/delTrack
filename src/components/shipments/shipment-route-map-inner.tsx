"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, MapPin, Navigation, Route } from "lucide-react";
import { useDelTrackTheme } from "@/context/theme-context";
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
      html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
        <span class="dt-map-pulse" style="position:absolute;inset:0;border-radius:9999px;background:${accentHex};opacity:0.32;"></span>
        <span style="position:relative;width:13px;height:13px;border-radius:9999px;background:${accentHex};border:2.5px solid ${ringBorder};box-shadow:0 2px 6px rgba(0,0,0,0.35);"></span>
      </div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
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
    html: `<div style="width:9px;height:9px;border-radius:9999px;background:${isDark ? "#9ca3af" : "#52525b"};border:2px solid ${ringBorder};"></div>`,
    iconSize: [9, 9],
    iconAnchor: [4.5, 4.5],
  });
}

export function ShipmentRouteMapInner({
  stops,
  status,
  originLabel,
  currentLabel,
  destinationLabel,
  heightClassName = "h-[240px] sm:h-[270px]",
}: ShipmentRouteMapProps) {
  const { resolvedTheme } = useDelTrackTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const currentMarkerRef = useRef<L.Marker | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const isDark = resolvedTheme === "dark";
  const accentHex = getStatusAccentHex(status);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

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
  }, []);

  // Draw route polylines & stop markers whenever stops, status, or theme changes
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayLayerRef.current;
    if (!map || !group || !mapReady) return;

    group.clearLayers();
    currentMarkerRef.current = null;
    if (stops.length === 0) return;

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
          weight: 3,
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

      const tooltipHtml = `<div style="font-family:var(--font-mono);font-size:11px;line-height:1.35;">
        <div style="font-weight:600;">${stop.label}</div>
        <div style="opacity:0.75;">${stop.location}${stop.timestamp ? ` · ${stop.timestamp}` : ""}</div>
      </div>`;

      marker.bindTooltip(tooltipHtml, {
        direction: "top",
        offset: [0, -8],
        className: "dt-leaflet-tooltip",
      });

      if (stop.kind === "current") {
        currentMarkerRef.current = marker;
      }
    }

    const currentStop = stops.find((s) => s.kind === "current") ?? stops[stops.length - 1];
    map.setView([currentStop.lat, currentStop.lng], 15);
  }, [stops, accentHex, isDark, mapReady]);

  // Quick animated zoom-in all the way to the package's current location
  const handleRecenterCurrent = () => {
    const map = mapRef.current;
    if (!map || stops.length === 0) return;

    const currentStop = stops.find((s) => s.kind === "current") ?? stops[stops.length - 1];
    map.flyTo([currentStop.lat, currentStop.lng], 15, {
      animate: true,
      duration: 0.65,
      easeLinearity: 0.3,
    });

    if (currentMarkerRef.current) {
      currentMarkerRef.current.openTooltip();
    }
  };

  // Zoom back out cleanly to see the full origin -> destination route
  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map || stops.length === 0) return;
    const latLngs = stops.map((s) => [s.lat, s.lng] as [number, number]);
    if (latLngs.length === 1) {
      map.flyTo(latLngs[0], 11, { animate: true, duration: 0.55 });
    } else {
      map.flyToBounds(L.latLngBounds(latLngs), {
        padding: [34, 34],
        maxZoom: 11,
        animate: true,
        duration: 0.6,
      });
    }
  };

  if (stops.length === 0) {
    return (
      <div className="dt-card flex flex-col items-center justify-center gap-2 p-6 text-center">
        <MapPin className="size-5 text-muted-foreground" aria-hidden="true" />
        <p className="text-[0.8rem] font-medium text-foreground">Route map unavailable</p>
        <p className="text-[0.72rem] text-muted-foreground">
          Coordinates will appear once carrier hub checkpoints are received.
        </p>
      </div>
    );
  }

  return (
    <div className="dt-card overflow-hidden">
      {/* Map Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className="flex size-6 items-center justify-center rounded-[7px]"
            style={{
              backgroundColor: "var(--icon-brand-bg)",
              color: "var(--icon-brand-fg)",
            }}
          >
            <Navigation className="size-3.5" aria-hidden="true" />
          </span>
          <span className="text-[0.76rem] font-semibold tracking-[0.04em] text-foreground uppercase">
            Live Route Map
          </span>
        </div>

        {/* Segmented Map Controls: Full Route | Recenter (Zoom to Package) */}
        <div className="dt-segmented">
          {stops.length > 1 && (
            <button
              type="button"
              onClick={handleFitRoute}
              title="Show full route"
              aria-label="Show full route"
              className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] px-2 py-1 text-[0.68rem] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Route className="size-3" aria-hidden="true" />
              <span className="hidden sm:inline">Route</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRecenterCurrent}
            title="Zoom to current package location"
            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] bg-primary px-2.5 py-1 text-[0.68rem] font-medium text-primary-foreground transition-opacity hover:opacity-88"
          >
            <Crosshair className="size-3" aria-hidden="true" />
            <span>Recenter</span>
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

      {/* Segmented Route Summary Footer */}
      <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-background/40 text-[0.72rem]">
        <div className="px-3.5 py-2.5">
          <span className="block text-[0.65rem] tracking-[0.06em] text-muted-foreground uppercase">
            Origin
          </span>
          <span className="mt-0.5 block truncate font-medium text-foreground">
            {originLabel ?? stops[0]?.location ?? "—"}
          </span>
        </div>
        <div className="px-3.5 py-2.5">
          <span className="block text-[0.65rem] tracking-[0.06em] text-muted-foreground uppercase">
            Current
          </span>
          <span className="mt-0.5 block truncate font-medium text-foreground">
            {currentLabel ??
              stops.find((s) => s.kind === "current")?.location ??
              stops[stops.length - 1]?.location ??
              "—"}
          </span>
        </div>
        <div className="px-3.5 py-2.5">
          <span className="block text-[0.65rem] tracking-[0.06em] text-muted-foreground uppercase">
            Destination
          </span>
          <span className="mt-0.5 block truncate font-medium text-foreground">
            {destinationLabel ?? stops[stops.length - 1]?.location ?? "—"}
          </span>
        </div>
      </div>
    </div>
  );
}
