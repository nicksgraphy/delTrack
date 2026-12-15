"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowDown, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useTrackingMode } from "@/context/tracking-mode-context";
import { cn } from "@/lib/utils";

const PULL_THRESHOLD = 68;
const MAX_PULL_DISTANCE = 108;

export function PullToRefresh({ children }: Readonly<{ children: React.ReactNode }>) {
  const { reloadShipments, refreshShipment } = useTrackingMode();

  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);

  const runRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const currentPath = typeof window !== "undefined" ? window.location.pathname : "/";
      const shipmentMatch = currentPath.match(/^\/shipments\/([^/]+)$/);
      if (shipmentMatch?.[1]) {
        const result = await refreshShipment(decodeURIComponent(shipmentMatch[1]));
        if (result.synced) {
          toast.success("Tracking checkpoints refreshed.");
        } else if (result.message) {
          toast.info(result.message);
        }
      } else {
        await reloadShipments();
        toast.success("Shipments refreshed.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh.");
    } finally {
      setRefreshing(false);
      setPullDistance(0);
    }
  }, [refreshShipment, reloadShipments]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (refreshing || e.touches.length !== 1) return;

    // Only activate when scrolled to the very top and not dragging inside the Leaflet map
    if (window.scrollY > 2) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(".leaflet-container, [data-no-pull-refresh='true']")) {
      return;
    }

    startYRef.current = e.touches[0].clientY;
    pullingRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (refreshing || startYRef.current === null || e.touches.length !== 1) return;

    const delta = e.touches[0].clientY - startYRef.current;
    if (delta <= 0) {
      if (pullingRef.current) {
        pullingRef.current = false;
        setPullDistance(0);
      }
      return;
    }

    if (window.scrollY > 2) {
      startYRef.current = null;
      pullingRef.current = false;
      setPullDistance(0);
      return;
    }

    pullingRef.current = true;
    // Elastic resistance curve
    const damped = Math.min(MAX_PULL_DISTANCE, Math.round(delta * 0.48));
    setPullDistance(damped);
  };

  const handleTouchEnd = () => {
    if (startYRef.current === null) return;
    startYRef.current = null;

    if (!pullingRef.current) return;
    pullingRef.current = false;

    if (pullDistance >= PULL_THRESHOLD && !refreshing) {
      setPullDistance(48);
      void runRefresh();
    } else {
      setPullDistance(0);
    }
  };

  const readyToRelease = pullDistance >= PULL_THRESHOLD;
  const visible = refreshing || pullDistance > 6;
  const indicatorHeight = refreshing ? 46 : pullDistance;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative flex-1"
    >
      {/* Minimal Pull-to-Refresh Indicator */}
      <div
        aria-live="polite"
        className={cn(
          "flex items-center justify-center overflow-hidden transition-[height,opacity] duration-200 ease-out",
          visible ? "opacity-100" : "opacity-0"
        )}
        style={{ height: `${indicatorHeight}px` }}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[0.7rem] font-medium text-foreground shadow-xs">
          {refreshing ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-amber-500" aria-hidden="true" />
              <span>Refreshing...</span>
            </>
          ) : readyToRelease ? (
            <>
              <RefreshCw className="size-3.5 text-amber-500" aria-hidden="true" />
              <span>Release to refresh</span>
            </>
          ) : (
            <>
              <ArrowDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span className="text-muted-foreground">Pull to refresh</span>
            </>
          )}
        </div>
      </div>

      {children}
    </div>
  );
}
