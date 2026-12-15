"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  PackageOpen,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTrackingMode } from "@/context/tracking-mode-context";
import { CARRIERS } from "@/lib/carriers/catalog";
import { filterAndSortShipments } from "@/lib/demo/demo-store";
import { cn } from "@/lib/utils";
import {
  computeShipmentCounts,
  type CarrierCode,
  type Shipment,
  type ShipmentSortOption,
} from "@/types/shipment";
import { AddShipmentDialog } from "@/components/shipments/add-shipment-dialog";
import { DeleteShipmentDialog } from "@/components/shipments/delete-shipment-dialog";
import { ShipmentCard } from "@/components/shipments/shipment-card";
import { ShipmentStats, type StatFilterKey } from "@/components/shipments/shipment-stats";
import { UpcomingDeliveryHero } from "@/components/shipments/upcoming-delivery-hero";

interface DashboardViewProps {
  onOpenAddShipment?: () => void;
}

const SORT_LABELS: Record<ShipmentSortOption, string> = {
  updated_desc: "Recently updated",
  eta_asc: "ETA soonest",
  created_desc: "Newest added",
};

function pickUpcomingSpotlight(activeShipments: readonly Shipment[]): Shipment | null {
  const outForDelivery = activeShipments.filter((s) => s.status === "out_for_delivery");
  if (outForDelivery.length > 0) return outForDelivery[0];

  const moving = activeShipments
    .filter((s) => s.status === "in_transit" || s.status === "info_received")
    .sort((a, b) => {
      const aEta = a.estimatedDeliveryAt ? Date.parse(a.estimatedDeliveryAt) : Infinity;
      const bEta = b.estimatedDeliveryAt ? Date.parse(b.estimatedDeliveryAt) : Infinity;
      return aEta - bEta;
    });
  if (moving.length > 0) return moving[0];

  return activeShipments[0] ?? null;
}

export function DashboardView({ onOpenAddShipment }: DashboardViewProps) {
  const {
    shipments,
    loading,
    error,
    liveStatus,
    reloadShipments,
    refreshShipment,
    updateShipment,
    deleteShipment,
  } = useTrackingMode();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatFilterKey>("all");
  const [carrierFilter, setCarrierFilter] = useState<CarrierCode | "all">("all");
  const [sort, setSort] = useState<ShipmentSortOption>("updated_desc");
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const activeShipments = useMemo(
    () => shipments.filter((s) => !s.isArchived),
    [shipments]
  );

  const counts = useMemo(() => computeShipmentCounts(activeShipments), [activeShipments]);

  const carrierCount = useMemo(
    () => new Set(activeShipments.map((s) => s.carrierCode)).size,
    [activeShipments]
  );

  const spotlightShipment = useMemo(
    () => pickUpcomingSpotlight(activeShipments),
    [activeShipments]
  );

  const filteredShipments = useMemo(
    () =>
      filterAndSortShipments(activeShipments, {
        archived: "false",
        search,
        status: statusFilter,
        carrier: carrierFilter,
        sort,
      }),
    [activeShipments, search, statusFilter, carrierFilter, sort]
  );

  const hasActiveFilters =
    search.trim().length > 0 || statusFilter !== "all" || carrierFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setCarrierFilter("all");
  };

  const handleOpenAdd = () => {
    if (onOpenAddShipment) {
      onOpenAddShipment();
      return;
    }
    setAddOpen(true);
  };

  const handleRefresh = async (shipment: Shipment) => {
    try {
      const result = await refreshShipment(shipment.id);
      if (!result.synced) {
        toast.info(
          result.message ||
            "No live carrier API configured. Add TRACKING_PROVIDER and TRACKING_API_KEY in .env.local."
        );
        return;
      }
      if (result.shipment) {
        toast.success(
          `Updated ${result.shipment.title || result.shipment.trackingNumber} (${result.shipment.status.replaceAll("_", " ")}).`
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh tracking.");
    }
  };

  const handleToggleArchive = async (shipment: Shipment) => {
    try {
      await updateShipment(shipment.id, { isArchived: !shipment.isArchived });
      toast.success(
        shipment.isArchived
          ? "Restored shipment to active dashboard."
          : "Moved shipment to History."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update shipment.");
    }
  };

  const handleConfirmDelete = async (shipment: Shipment) => {
    try {
      await deleteShipment(shipment.id);
      toast.success(`Deleted ${shipment.title || shipment.trackingNumber}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete shipment.");
    }
  };

  const filterTabs: readonly { key: StatFilterKey; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.active },
    ...(counts.pending > 0
      ? [{ key: "pending" as const, label: "Pending", count: counts.pending }]
      : []),
    { key: "in_transit", label: "Transit", count: counts.inTransit },
    { key: "out_for_delivery", label: "Out", count: counts.outForDelivery },
    { key: "delivered", label: "Delivered", count: counts.delivered },
    { key: "exception", label: "Delay", count: counts.exception },
  ];

  return (
    <div className="space-y-5">
      {/* Top Track Search Bar + Add Shipment Action Button */}
      <section aria-label="Search shipments" className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Track or search packages (tracking #, item, carrier, city)..."
            className="h-11 w-full rounded-[13px] border border-border bg-card pr-9 pl-10 text-[0.78rem] text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:border-foreground"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          aria-label="Add Shipment"
          title="Add Shipment"
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[13px] bg-primary px-3.5 text-[0.76rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">ADD</span>
        </button>
      </section>

      {/* Live Mode Error / Configuration Banner */}
      {error && (
        <section
          role="alert"
          className="dt-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
          style={{
            borderColor: "var(--tint-exception-border)",
          }}
        >
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[9px]"
              style={{
                backgroundColor: "var(--icon-rose-bg)",
                color: "var(--icon-rose-fg)",
              }}
            >
              <AlertCircle className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.8rem] font-semibold text-foreground">
                Live Mode unavailable
              </p>
              <p className="mt-0.5 text-[0.73rem] leading-relaxed text-muted-foreground">
                {error}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void reloadShipments()}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] border border-border bg-background px-3 text-[0.72rem] font-medium text-foreground transition-colors hover:bg-muted"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </section>
      )}

      {/* Carrier API Setup Notice (only if Supabase is up but carrier provider isn't) */}
      {!error && liveStatus?.supabaseConfigured && !liveStatus.providerConfigured && (
        <section className="dt-card px-4 py-3">
          <p className="text-[0.76rem] font-semibold text-foreground">
            Supabase connected · Carrier API not configured yet
          </p>
          <p className="mt-0.5 text-[0.71rem] leading-relaxed text-muted-foreground">
            Shipments are saved in PostgreSQL, but live UPS/FedEx/USPS scans stay{" "}
            <span className="font-semibold text-foreground">Pending</span> until you set{" "}
            <code>TRACKING_PROVIDER</code> &amp; <code>TRACKING_API_KEY</code> in{" "}
            <code>.env.local</code>.
          </p>
        </section>
      )}

      {/* Loading Skeleton State */}
      {loading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading shipments">
          <Skeleton className="h-52 w-full rounded-[18px]" />
          <Skeleton className="h-24 w-full rounded-[15px]" />
          <div className="space-y-2.5">
            <Skeleton className="h-[72px] w-full rounded-[15px]" />
            <Skeleton className="h-[72px] w-full rounded-[15px]" />
            <Skeleton className="h-[72px] w-full rounded-[15px]" />
          </div>
        </div>
      ) : (
        <>
          {/* Upcoming Delivery Spotlight Card */}
          {spotlightShipment && <UpcomingDeliveryHero shipment={spotlightShipment} />}

          {/* Unified 4-Column Segmented Stat Strip */}
          <ShipmentStats
            counts={counts}
            carrierCount={carrierCount}
            selectedStatus={statusFilter}
            onSelectStatus={setStatusFilter}
          />

          {/* Shipments Toolbar + List */}
          <section aria-label="Tracked shipments" className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[0.9rem] font-bold tracking-[-0.02em] text-foreground uppercase">
                  Shipments
                </h2>
                <span className="dt-tabular rounded-[6px] bg-muted px-2 py-0.5 text-[0.68rem] font-semibold text-muted-foreground">
                  {filteredShipments.length} / {activeShipments.length}
                </span>
                <Link
                  href="/history"
                  className="ml-auto text-[0.72rem] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:ml-1"
                >
                  History
                </Link>
              </div>

              {/* Segmented Status Switcher */}
              <div className="dt-segmented max-w-full overflow-x-auto">
                {filterTabs.map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-[0.71rem] font-medium whitespace-nowrap transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <span>{tab.label}</span>
                      <span className="dt-tabular text-[0.66rem] opacity-75">{tab.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary Carrier & Sort Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                  <span>Filter:</span>
                </div>

                <Select
                  value={carrierFilter}
                  onValueChange={(val) => setCarrierFilter((val ?? "all") as CarrierCode | "all")}
                >
                  <SelectTrigger className="h-8 w-[155px] rounded-[10px] bg-card text-[0.72rem]">
                    <SelectValue placeholder="All carriers" />
                  </SelectTrigger>
                  <SelectContent className="font-mono text-xs">
                    <SelectItem value="all">All carriers</SelectItem>
                    {CARRIERS.map((carrier) => (
                      <SelectItem key={carrier.code} value={carrier.code}>
                        {carrier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={sort}
                  onValueChange={(val) => setSort((val ?? "updated_desc") as ShipmentSortOption)}
                >
                  <SelectTrigger className="h-8 w-[165px] rounded-[10px] bg-card text-[0.72rem]">
                    <SelectValue>{SORT_LABELS[sort]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="font-mono text-xs">
                    <SelectItem value="updated_desc">Recently updated</SelectItem>
                    <SelectItem value="eta_asc">ETA soonest</SelectItem>
                    <SelectItem value="created_desc">Newest added</SelectItem>
                  </SelectContent>
                </Select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[10px] border border-border bg-card px-2.5 text-[0.7rem] font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="size-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <span className="text-[0.68rem] text-muted-foreground">LIVE · SUPABASE</span>
            </div>

            {/* Filtered Shipment Rows or Clean Empty States */}
            {filteredShipments.length > 0 ? (
              <div className="space-y-2.5">
                {filteredShipments.map((shipment) => (
                  <ShipmentCard
                    key={shipment.id}
                    shipment={shipment}
                    onRefresh={handleRefresh}
                    onToggleArchive={handleToggleArchive}
                    onRequestDelete={setDeleteTarget}
                  />
                ))}
              </div>
            ) : activeShipments.length === 0 ? (
              <div className="dt-card flex flex-col items-center justify-center px-6 py-12 text-center">
                <span
                  className="flex size-12 items-center justify-center rounded-[14px]"
                  style={{
                    backgroundColor: "var(--icon-brand-bg)",
                    color: "var(--icon-brand-fg)",
                  }}
                >
                  <PackageOpen className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[0.92rem] font-bold text-foreground">
                  No active shipments yet
                </h3>
                <p className="mt-1 max-w-sm text-[0.76rem] text-muted-foreground">
                  Add your first tracking number to monitor delivery progress, carrier checkpoints,
                  and route maps in one place.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="mt-5 inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] bg-primary px-4 text-[0.78rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Add Shipment</span>
                </button>
              </div>
            ) : (
              <div className="dt-card flex flex-col items-center justify-center px-6 py-10 text-center">
                <p className="text-[0.84rem] font-semibold text-foreground">
                  No shipments match your filters
                </p>
                <p className="mt-1 text-[0.74rem] text-muted-foreground">
                  Try clearing your search term, status tab, or carrier filter.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-background px-3.5 text-[0.74rem] font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {/* Add Shipment Modal (auto-prefills if search looks like a tracking number) */}
      <AddShipmentDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        initialTrackingNumber={
          filteredShipments.length === 0 && /^[A-Za-z0-9\s\-_#]{6,40}$/.test(search.trim())
            ? search.trim()
            : ""
        }
      />

      {/* Delete Confirmation Dialog */}
      <DeleteShipmentDialog
        shipment={deleteTarget}
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
