"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  PackageX,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { CarrierBadge } from "@/components/shipments/carrier-badge";
import { DeleteShipmentDialog } from "@/components/shipments/delete-shipment-dialog";
import { ShipmentRouteMap } from "@/components/shipments/shipment-route-map";
import { StatusBadge } from "@/components/shipments/status-badge";
import { TrackingProgress } from "@/components/shipments/tracking-progress";
import { TrackingTimeline } from "@/components/shipments/tracking-timeline";
import { useTrackingMode } from "@/context/tracking-mode-context";
import { getCarrierTrackingUrl } from "@/lib/carriers/catalog";
import { formatEtaFull, formatRelativeTime } from "@/lib/format";
import { buildRouteStopsForShipment } from "@/lib/geo/build-route-stops";
import type { Shipment } from "@/types/shipment";

interface ShipmentDetailViewProps {
  shipmentId: string;
}

export function ShipmentDetailView({ shipmentId }: ShipmentDetailViewProps) {
  const router = useRouter();
  const {
    hydrated,
    loading,
    liveStatus,
    getShipmentById,
    refreshShipment,
    updateShipment,
    deleteShipment,
  } = useTrackingMode();

  const contextShipment = getShipmentById(shipmentId);
  const [fetchedLiveShipment, setFetchedLiveShipment] = useState<Shipment | null>(null);
  const [fetchingSingle, setFetchingSingle] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // If deep-linking before the list has this item, fetch directly
  useEffect(() => {
    if (!hydrated || contextShipment) {
      return;
    }

    let cancelled = false;
    const loadSingle = async () => {
      setFetchingSingle(true);
      try {
        const res = await fetch(`/api/shipments/${encodeURIComponent(shipmentId)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as { shipment?: Shipment };
        if (!cancelled && json.shipment) {
          setFetchedLiveShipment(json.shipment);
        }
      } catch {
        // Handled cleanly by not-found fallback
      } finally {
        if (!cancelled) setFetchingSingle(false);
      }
    };

    void loadSingle();
    return () => {
      cancelled = true;
    };
  }, [hydrated, contextShipment, shipmentId]);

  const shipment = contextShipment ?? fetchedLiveShipment;

  const routeStops = useMemo(
    () => (shipment ? buildRouteStopsForShipment(shipment) : []),
    [shipment]
  );

  if (!hydrated || loading || fetchingSingle) {
    return (
      <div className="mx-auto max-w-[740px] space-y-4" aria-busy="true">
        <Skeleton className="h-16 w-full rounded-[15px]" />
        <Skeleton className="h-12 w-full rounded-[15px]" />
        <Skeleton className="h-14 w-full rounded-[15px]" />
        <Skeleton className="h-[290px] w-full rounded-[15px]" />
        <Skeleton className="h-56 w-full rounded-[15px]" />
      </div>
    );
  }

  if (!shipment) {
    return (
      <section className="dt-card mx-auto max-w-md p-6 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-[12px] bg-muted text-muted-foreground">
          <PackageX className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-3 text-[1rem] font-bold text-foreground">Shipment not found</h1>
        <p className="mt-1 text-[0.76rem] leading-relaxed text-muted-foreground">
          This tracking record does not exist or may have been deleted.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border border-border bg-card px-3.5 text-[0.75rem] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </section>
    );
  }

  const carrierUrl = getCarrierTrackingUrl(shipment.carrierCode, shipment.trackingNumber);
  const currentLocation =
    shipment.events[0]?.location ?? shipment.originLocation ?? shipment.destinationLocation;

  const handleCopyTracking = async () => {
    try {
      await navigator.clipboard.writeText(shipment.trackingNumber);
      setCopied(true);
      toast.success("Tracking number copied to clipboard.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy to clipboard.");
    }
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const result = await refreshShipment(shipment.id);
      if (result.shipment) {
        setFetchedLiveShipment(result.shipment);
      }

      if (!result.synced) {
        toast.info(
          result.message ||
            "No live carrier API configured. Set TRACKING_PROVIDER and TRACKING_API_KEY in .env.local to fetch real scans."
        );
        return;
      }

      toast.success(result.message || "Tracking status updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh tracking status.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleArchive = async () => {
    if (archiving) return;
    setArchiving(true);
    try {
      const updated = await updateShipment(shipment.id, {
        isArchived: !shipment.isArchived,
      });
      if (updated) {
        setFetchedLiveShipment(updated);
        toast.success(
          updated.isArchived ? "Moved shipment to History." : "Restored shipment to Dashboard."
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update shipment.");
    } finally {
      setArchiving(false);
    }
  };

  const handleDelete = async (target: Shipment) => {
    await deleteShipment(target.id);
    toast.success(`Deleted ${target.title || target.trackingNumber}.`);
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-[740px] space-y-4">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={shipment.status} showDot />
            <CarrierBadge
              carrierCode={shipment.carrierCode}
              carrierName={shipment.carrierName}
            />
            {shipment.isArchived && (
              <span className="rounded-[6px] bg-muted px-2 py-0.5 text-[0.66rem] font-semibold text-muted-foreground uppercase">
                Archived
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[1.15rem] font-bold tracking-[-0.03em] text-foreground sm:text-[1.35rem]">
              #{shipment.trackingNumber}
            </h1>
            <button
              type="button"
              onClick={handleCopyTracking}
              aria-label="Copy tracking number"
              title="Copy tracking number"
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-500" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <p className="mt-0.5 text-[0.78rem] text-muted-foreground">
            {shipment.title ? `${shipment.title} · ` : ""}
            {shipment.statusDetail || "Tracking active"}
          </p>
        </div>

        <Link
          href={shipment.isArchived ? "/history" : "/"}
          aria-label="Close shipment details"
          className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-border bg-card text-foreground transition-colors hover:bg-muted"
        >
          <X className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Segmented Action Strip */}
      <div className="dt-card grid grid-cols-2 divide-x divide-border overflow-hidden text-[0.76rem]">
        {carrierUrl ? (
          <a
            href={carrierUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 py-3 font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            <ExternalLink
              className="size-3.5"
              style={{ color: "var(--icon-blue-fg)" }}
              aria-hidden="true"
            />
            <span>Carrier page</span>
          </a>
        ) : (
          <div className="flex items-center justify-center gap-2 px-4 py-3 text-muted-foreground">
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span>Custom carrier</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex cursor-pointer items-center justify-center gap-2 px-4 py-3 font-medium text-foreground transition-colors hover:bg-muted/60 disabled:opacity-60"
        >
          {refreshing ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw
              className="size-3.5"
              style={{ color: "var(--icon-orange-fg)" }}
              aria-hidden="true"
            />
          )}
          <span>{refreshing ? "Refreshing..." : "Refresh status"}</span>
        </button>
      </div>

      {/* Estimated Delivery / Delivered Spotlight Banner */}
      {shipment.status === "delivered" ? (
        <div
          className="flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3.5 text-[0.8rem]"
          style={{
            backgroundColor: "var(--tint-delivered-bg)",
            borderColor: "var(--tint-delivered-border)",
            color: "var(--tint-delivered-title)",
          }}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            <span>Delivered</span>
          </span>
          <span className="dt-tabular font-bold uppercase">
            {formatEtaFull(shipment.deliveredAt ?? shipment.lastCheckpointAt)}
          </span>
        </div>
      ) : (
        <div className="dt-brand-surface flex items-center justify-between gap-3 rounded-[14px] px-4 py-3.5 text-[0.8rem]">
          <span className="inline-flex items-center gap-2 font-medium">
            <CalendarClock className="size-4" aria-hidden="true" />
            <span>Estimated delivery</span>
          </span>
          <span className="dt-tabular font-bold uppercase">
            {formatEtaFull(shipment.estimatedDeliveryAt)}
          </span>
        </div>
      )}

      {/* Live Mode Unconfigured Carrier Provider Helper */}
      {shipment.mode === "live" && liveStatus && !liveStatus.providerConfigured && (
        <section className="dt-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-[0.76rem] font-semibold text-foreground">
              Carrier API not configured (`TRACKING_PROVIDER=none`)
            </p>
            <p className="mt-0.5 text-[0.71rem] leading-relaxed text-muted-foreground">
              This shipment is saved in Supabase, but automatic {shipment.carrierName} scans, ETA,
              and route coordinates require a carrier API key (e.g. AfterShip or generic HTTP
              adapter) in <code>.env.local</code>.
            </p>
          </div>
          {carrierUrl && (
            <a
              href={carrierUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] bg-primary px-3 text-[0.71rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88"
            >
              <span>Track on {shipment.carrierName}</span>
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          )}
        </section>
      )}

      {/* Interactive Package Route Map */}
      <ShipmentRouteMap
        stops={routeStops}
        status={shipment.status}
        originLabel={shipment.originLocation}
        currentLabel={currentLocation}
        destinationLabel={shipment.destinationLocation}
      />

      {/* Segmented Milestone Progress Card */}
      <section className="dt-card p-4">
        <TrackingProgress status={shipment.status} variant="detailed" />
      </section>

      {/* Tracking Event Timeline */}
      <TrackingTimeline events={shipment.events} />

      {/* Segmented Summary Metadata Card */}
      <section className="dt-card divide-y divide-border overflow-hidden text-[0.76rem]">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-muted-foreground">Tracking Number</span>
          <span className="truncate font-semibold text-foreground">{shipment.trackingNumber}</span>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-muted-foreground">Carrier</span>
          <span className="font-semibold text-foreground">{shipment.carrierName}</span>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-muted-foreground">Route</span>
          <span className="truncate font-semibold text-foreground">
            {shipment.originLocation || "Origin TBD"} → {shipment.destinationLocation || "Dest TBD"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-muted-foreground">Last Synced</span>
          <span className="dt-tabular font-semibold text-foreground">
            {formatRelativeTime(shipment.lastSyncedAt ?? shipment.updatedAt)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-muted-foreground">Data Source</span>
          <span className="font-semibold text-foreground uppercase">Supabase</span>
        </div>
      </section>

      {/* Bottom Management Bar */}
      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleToggleArchive}
          disabled={archiving}
          title={shipment.isArchived ? "Restore to active dashboard" : "Move to history"}
          aria-label={shipment.isArchived ? "Restore to active dashboard" : "Move to history"}
          className="dt-card flex size-11 shrink-0 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          {shipment.isArchived ? (
            <ArchiveRestore className="size-4" aria-hidden="true" />
          ) : (
            <Archive className="size-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          title="Delete shipment"
          aria-label="Delete shipment"
          className="dt-card flex size-11 shrink-0 cursor-pointer items-center justify-center text-destructive transition-colors hover:bg-destructive/10"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>

        <Link
          href={shipment.isArchived ? "/history" : "/"}
          className="flex h-11 flex-1 items-center justify-center rounded-[13px] bg-primary text-[0.78rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88"
        >
          {shipment.isArchived ? "BACK TO HISTORY" : "BACK TO SHIPMENTS"}
        </Link>
      </div>

      <DeleteShipmentDialog
        shipment={shipment}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
      />
    </div>
  );
}
