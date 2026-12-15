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
  CircleCheckBig,
  Copy,
  ExternalLink,
  Loader2,
  PackageX,
  PencilLine,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CarrierBadge } from "@/components/shipments/carrier-badge";
import { DeleteShipmentDialog } from "@/components/shipments/delete-shipment-dialog";
import { EditShipmentDialog } from "@/components/shipments/edit-shipment-dialog";
import { ShipmentDetailSkeleton } from "@/components/shipments/page-skeletons";
import { ShipmentRouteMap } from "@/components/shipments/shipment-route-map";
import { StatusBadge } from "@/components/shipments/status-badge";
import { TrackingProgress } from "@/components/shipments/tracking-progress";
import { TrackingTimeline } from "@/components/shipments/tracking-timeline";
import { useTrackingMode } from "@/context/tracking-mode-context";
import { getCarrierTrackingUrl } from "@/lib/carriers/catalog";
import {
  formatCarrierMessage,
  formatEtaFull,
  formatRelativeTime,
  getCurrentPackageLocation,
  getDestinationPackageLocation,
  getOriginPackageLocation,
} from "@/lib/format";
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
  const [editOpen, setEditOpen] = useState(false);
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
    return <ShipmentDetailSkeleton />;
  }

  if (!shipment) {
    return (
      <section className="dt-card mx-auto max-w-md p-7 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-[12px] bg-muted text-muted-foreground">
          <PackageX className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-3.5 text-[1.1rem] font-bold text-foreground">Shipment not found</h1>
        <p className="mt-1.5 text-[0.84rem] leading-relaxed text-muted-foreground">
          This tracking record does not exist or may have been deleted.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-border bg-card px-4 text-[0.84rem] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </section>
    );
  }

  const carrierUrl = getCarrierTrackingUrl(shipment.carrierCode, shipment.trackingNumber);
  const currentLocation = getCurrentPackageLocation(shipment);
  const originDisplay = getOriginPackageLocation(shipment);
  const destinationDisplay = getDestinationPackageLocation(shipment);
  const statusDetailText = formatCarrierMessage(shipment.statusDetail);
  const displayTitle = shipment.title?.trim() || `#${shipment.trackingNumber}`;

  const handleCopyTracking = async () => {
    try {
      await navigator.clipboard.writeText(shipment.trackingNumber);
      setCopied(true);
      toast.success("Tracking number copied.");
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
        toast.info(result.message || "No new carrier updates yet.");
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
    <div className="mx-auto max-w-[760px] space-y-4">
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
              <span className="rounded-[7px] bg-muted px-2.5 py-0.5 text-[0.76rem] font-semibold text-muted-foreground">
                Archived
              </span>
            )}
          </div>

          <h1 className="mt-2.5 truncate text-[1.3rem] font-bold tracking-[-0.03em] text-foreground sm:text-[1.5rem]">
            {displayTitle}
          </h1>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="truncate text-[0.86rem] font-medium text-muted-foreground">
              #{shipment.trackingNumber}
            </span>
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

          {statusDetailText && (
            <p className="mt-1 text-[0.86rem] leading-snug text-muted-foreground">
              {statusDetailText}
            </p>
          )}
        </div>

        <Link
          href={shipment.isArchived ? "/history" : "/"}
          aria-label="Close shipment details"
          className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-border bg-card text-foreground transition-colors hover:bg-muted"
        >
          <X className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Segmented Action Strip (Carrier Page | Edit | Refresh) */}
      <div className="dt-card grid grid-cols-3 divide-x divide-border overflow-hidden text-[0.82rem]">
        {carrierUrl ? (
          <a
            href={carrierUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-3 py-3.5 font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            <ExternalLink
              className="size-4 shrink-0"
              style={{ color: "var(--icon-blue-fg)" }}
              aria-hidden="true"
            />
            <span className="truncate">Carrier</span>
          </a>
        ) : (
          <div className="flex items-center justify-center gap-2 px-3 py-3.5 text-muted-foreground">
            <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Carrier</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="flex cursor-pointer items-center justify-center gap-2 px-3 py-3.5 font-medium text-foreground transition-colors hover:bg-muted/60"
        >
          <PencilLine
            className="size-4 shrink-0"
            style={{ color: "var(--icon-brand-fg)" }}
            aria-hidden="true"
          />
          <span className="truncate">Edit</span>
        </button>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex cursor-pointer items-center justify-center gap-2 px-3 py-3.5 font-medium text-foreground transition-colors hover:bg-muted/60 disabled:opacity-60"
        >
          {refreshing ? (
            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw
              className="size-4 shrink-0"
              style={{ color: "var(--icon-orange-fg)" }}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{refreshing ? "Updating..." : "Refresh"}</span>
        </button>
      </div>

      {/* Estimated Delivery / Delivered Spotlight Banner */}
      {shipment.status === "delivered" ? (
        <div
          className="flex items-center justify-between gap-3 rounded-[14px] border px-4 py-4 text-[0.9rem]"
          style={{
            backgroundColor: "var(--tint-delivered-bg)",
            borderColor: "var(--tint-delivered-border)",
            color: "var(--tint-delivered-title)",
          }}
        >
          <span className="inline-flex items-center gap-2.5 font-semibold">
            <CircleCheckBig className="size-[18px]" aria-hidden="true" />
            <span>Delivered</span>
          </span>
          <span className="dt-tabular font-bold">
            {formatEtaFull(shipment.deliveredAt ?? shipment.lastCheckpointAt)}
          </span>
        </div>
      ) : (
        <div className="dt-brand-surface flex items-center justify-between gap-3 rounded-[14px] px-4 py-4 text-[0.9rem]">
          <span className="inline-flex items-center gap-2.5 font-semibold">
            <CalendarClock className="size-[18px]" aria-hidden="true" />
            <span>Estimated delivery</span>
          </span>
          <span className="dt-tabular font-bold">
            {formatEtaFull(shipment.estimatedDeliveryAt)}
          </span>
        </div>
      )}

      {/* Interactive Package Route Map */}
      <ShipmentRouteMap
        stops={routeStops}
        status={shipment.status}
        originLabel={originDisplay}
        currentLabel={currentLocation}
        destinationLabel={destinationDisplay}
      />

      {/* Segmented Milestone Progress Card */}
      <section className="dt-card p-5">
        <TrackingProgress status={shipment.status} variant="detailed" />
      </section>

      {/* Tracking Event Timeline */}
      <TrackingTimeline events={shipment.events} />

      {/* Clean Summary Card */}
      <section className="dt-card divide-y divide-border overflow-hidden text-[0.86rem]">
        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <span className="text-muted-foreground">Tracking Number</span>
          <span className="truncate font-semibold text-foreground">{shipment.trackingNumber}</span>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <span className="text-muted-foreground">Carrier</span>
          <span className="font-semibold text-foreground">{shipment.carrierName}</span>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <span className="text-muted-foreground">Current Location</span>
          <span className="truncate font-semibold text-foreground">{currentLocation}</span>
        </div>
        {destinationDisplay && (
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <span className="text-muted-foreground">Destination</span>
            <span className="truncate font-semibold text-foreground">
              {destinationDisplay}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <span className="text-muted-foreground">Last Updated</span>
          <span className="dt-tabular font-semibold text-foreground">
            {formatRelativeTime(shipment.lastSyncedAt ?? shipment.updatedAt)}
          </span>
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
          className="dt-card flex size-12 shrink-0 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-muted disabled:opacity-50"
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
          className="dt-card flex size-12 shrink-0 cursor-pointer items-center justify-center text-destructive transition-colors hover:bg-destructive/10"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>

        <Link
          href={shipment.isArchived ? "/history" : "/"}
          className="flex h-12 flex-1 items-center justify-center rounded-[13px] bg-primary text-[0.88rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88"
        >
          {shipment.isArchived ? "Back to History" : "Back to Shipments"}
        </Link>
      </div>

      <EditShipmentDialog
        shipment={shipment}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={(updated) => setFetchedLiveShipment(updated)}
      />

      <DeleteShipmentDialog
        shipment={shipment}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
      />
    </div>
  );
}
