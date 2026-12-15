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
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-8 w-16 rounded-[9px]" />
        </div>
        <Skeleton className="h-[260px] w-full rounded-none sm:h-[290px]" />
        <div className="grid grid-cols-3 divide-x divide-border border-t border-border p-3.5">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="mx-3 h-9 w-24" />
          <Skeleton className="mx-3 h-9 w-24" />
        </div>
      </div>
    ),
  }
);

export function ShipmentRouteMap(props: ShipmentRouteMapProps) {
  return <DynamicRouteMap {...props} />;
}

export type { RouteMapStop, ShipmentRouteMapProps } from "@/components/shipments/shipment-route-map-inner";
