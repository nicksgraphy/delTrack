"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CircleCheckBig,
  Clock4,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DeleteShipmentDialog } from "@/components/shipments/delete-shipment-dialog";
import { EditShipmentDialog } from "@/components/shipments/edit-shipment-dialog";
import { HistorySkeleton } from "@/components/shipments/page-skeletons";
import { ShipmentCard } from "@/components/shipments/shipment-card";
import { useTrackingMode } from "@/context/tracking-mode-context";
import { CARRIERS } from "@/lib/carriers/catalog";
import { filterAndSortShipments } from "@/lib/demo/demo-store";
import { cn } from "@/lib/utils";
import type { CarrierCode, Shipment } from "@/types/shipment";

type HistoryScope = "all_history" | "delivered" | "archived";

export function HistoryView() {
  const {
    hydrated,
    shipments,
    loading,
    error,
    reloadShipments,
    updateShipment,
    deleteShipment,
  } = useTrackingMode();

  const [scope, setScope] = useState<HistoryScope>("all_history");
  const [search, setSearch] = useState("");
  const [carrierFilter, setCarrierFilter] = useState<CarrierCode | "all">("all");
  const [editTarget, setEditTarget] = useState<Shipment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);

  const allHistoryShipments = useMemo(
    () => shipments.filter((s) => s.isArchived || s.status === "delivered"),
    [shipments]
  );

  const deliveredCount = useMemo(
    () => allHistoryShipments.filter((s) => s.status === "delivered").length,
    [allHistoryShipments]
  );

  const archivedCount = useMemo(
    () => allHistoryShipments.filter((s) => s.isArchived).length,
    [allHistoryShipments]
  );

  const filteredHistory = useMemo(() => {
    const scoped =
      scope === "delivered"
        ? allHistoryShipments.filter((s) => s.status === "delivered")
        : scope === "archived"
          ? allHistoryShipments.filter((s) => s.isArchived)
          : allHistoryShipments;

    return filterAndSortShipments(scoped, {
      archived: "all",
      search,
      carrier: carrierFilter,
      sort: "updated_desc",
    });
  }, [allHistoryShipments, scope, search, carrierFilter]);

  const hasFilters =
    search.trim().length > 0 || carrierFilter !== "all" || scope !== "all_history";

  if (!hydrated || loading) {
    return <HistorySkeleton />;
  }

  const handleToggleArchive = async (shipment: Shipment) => {
    try {
      await updateShipment(shipment.id, { isArchived: !shipment.isArchived });
      toast.success(
        shipment.isArchived
          ? "Restored shipment to active Dashboard."
          : "Archived shipment into History."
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

  const scopeTabs: readonly { key: HistoryScope; label: string; count: number }[] = [
    { key: "all_history", label: "All", count: allHistoryShipments.length },
    { key: "delivered", label: "Delivered", count: deliveredCount },
    { key: "archived", label: "Archived", count: archivedCount },
  ];

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex size-11 shrink-0 items-center justify-center rounded-[12px]"
            style={{
              backgroundColor: "var(--icon-green-bg)",
              color: "var(--icon-green-fg)",
            }}
          >
            <Clock4 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-[1.28rem] font-bold tracking-[-0.03em] text-foreground uppercase">
              Shipment History
            </h1>
            <p className="text-[0.84rem] text-muted-foreground">
              Delivered and archived packages
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-border bg-card px-3.5 text-[0.84rem] font-medium text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Dashboard</span>
        </Link>
      </div>

      {/* Error Banner */}
      {error && (
        <section
          role="alert"
          className="dt-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
          style={{ borderColor: "var(--tint-exception-border)" }}
        >
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px]"
              style={{
                backgroundColor: "var(--icon-rose-bg)",
                color: "var(--icon-rose-fg)",
              }}
            >
              <AlertCircle className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.9rem] font-semibold text-foreground">
                Unable to load shipment history
              </p>
              <p className="mt-0.5 text-[0.82rem] text-muted-foreground">{error}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void reloadShipments()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-background px-3.5 text-[0.82rem] font-medium text-foreground hover:bg-muted"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </section>
      )}

      {/* Search + Segmented Scope + Carrier Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search history..."
            className="h-11 w-full rounded-[12px] border border-border bg-card pr-9 pl-10 text-[0.88rem] text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:border-foreground"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="dt-segmented">
            {scopeTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setScope(tab.key)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[0.82rem] font-medium transition-colors",
                  scope === tab.key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span className="dt-tabular text-[0.76rem] opacity-75">{tab.count}</span>
              </button>
            ))}
          </div>

          <Select
            value={carrierFilter}
            onValueChange={(val) => setCarrierFilter((val ?? "all") as CarrierCode | "all")}
          >
            <SelectTrigger className="h-10 w-[168px] rounded-[11px] bg-card text-[0.82rem]">
              <SelectValue placeholder="All carriers" />
            </SelectTrigger>
            <SelectContent className="font-mono text-sm">
              <SelectItem value="all">All carriers</SelectItem>
              {CARRIERS.map((carrier) => (
                <SelectItem key={carrier.code} value={carrier.code}>
                  {carrier.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* History List / Empty States */}
      {filteredHistory.length > 0 ? (
        <div className="space-y-3">
          {filteredHistory.map((shipment) => (
            <ShipmentCard
              key={shipment.id}
              shipment={shipment}
              onEdit={setEditTarget}
              onToggleArchive={handleToggleArchive}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      ) : (
        <section className="dt-card flex flex-col items-center justify-center px-6 py-12 text-center">
          <span
            className="flex size-12 items-center justify-center rounded-[12px]"
            style={{
              backgroundColor: "var(--icon-green-bg)",
              color: "var(--icon-green-fg)",
            }}
          >
            <CircleCheckBig className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-3.5 text-[1rem] font-bold text-foreground">
            {hasFilters ? "No matching history records" : "No completed shipments yet"}
          </h2>
          <p className="mt-1.5 max-w-sm text-[0.84rem] leading-relaxed text-muted-foreground">
            {hasFilters
              ? "Try clearing your search or changing the history tab."
              : "Delivered or archived packages will appear here so you can review past routes and timelines."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setScope("all_history");
                setSearch("");
                setCarrierFilter("all");
              }}
              className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-[11px] border border-border bg-background px-4 text-[0.84rem] font-medium text-foreground hover:bg-muted"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}
        </section>
      )}

      <EditShipmentDialog
        shipment={editTarget}
        open={Boolean(editTarget)}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      />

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
