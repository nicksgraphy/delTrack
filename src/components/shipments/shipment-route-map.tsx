"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { ShipmentRouteMapProps } from "@/components/shipments/shipment-route-map-inner";

const DynamicRouteMap = dynamic(
  () =>
    import("@/components/shipments/shipment-route-map-inner").then(
      (mod) => mod.ShipmentRouteMapInner
    ),
  {
    ssr: false,
    loading: () => (
      <div className="dt-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-20 rounded-[8px]" />
        </div>
        <Skeleton className="h-[240px] w-full rounded-none sm:h-[270px]" />
        <div className="grid grid-cols-3 divide-x divide-border border-t border-border p-3">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="mx-3 h-8 w-24" />
          <Skeleton className="mx-3 h-8 w-24" />
        </div>
      </div>
    ),
  }
);

export function ShipmentRouteMap(props: ShipmentRouteMapProps) {
  return <DynamicRouteMap {...props} />;
}

export type { RouteMapStop, ShipmentRouteMapProps } from "@/components/shipments/shipment-route-map-inner";
