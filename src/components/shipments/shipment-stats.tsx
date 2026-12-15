"use client";

import { BadgeCheck, Layers, Route, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ShipmentStatus, ShipmentSummaryCounts } from "@/types/shipment";

export type StatFilterKey = "all" | ShipmentStatus;

interface ShipmentStatsProps {
  counts: ShipmentSummaryCounts;
  carrierCount: number;
  selectedStatus: StatFilterKey;
  onSelectStatus: (status: StatFilterKey) => void;
}

export function ShipmentStats({
  counts,
  carrierCount,
  selectedStatus,
  onSelectStatus,
}: ShipmentStatsProps) {
  const movingCount = counts.inTransit + counts.outForDelivery;

  const cells: readonly {
    key: StatFilterKey;
    label: string;
    count: number;
    sub: string;
    icon: typeof Layers;
    iconBg: string;
    iconFg: string;
    iconBorder: string;
  }[] = [
    {
      key: "all",
      label: "Active",
      count: counts.active,
      sub: `${carrierCount} ${carrierCount === 1 ? "carrier" : "carriers"}`,
      icon: Layers,
      iconBg: "var(--icon-brand-bg)",
      iconFg: "var(--icon-brand-fg)",
      iconBorder: "var(--icon-brand-border)",
    },
    {
      key: "in_transit",
      label: "Transit",
      count: movingCount,
      sub:
        counts.outForDelivery > 0
          ? `${counts.outForDelivery} out`
          : `${counts.infoReceived} label`,
      icon: Route,
      iconBg: "var(--icon-blue-bg)",
      iconFg: "var(--icon-blue-fg)",
      iconBorder: "var(--icon-blue-border)",
    },
    {
      key: "delivered",
      label: "Delivered",
      count: counts.delivered,
      sub: counts.delivered > 0 ? "arrived" : "none",
      icon: BadgeCheck,
      iconBg: "var(--icon-green-bg)",
      iconFg: "var(--icon-green-fg)",
      iconBorder: "var(--icon-green-border)",
    },
    {
      key: "exception",
      label: "Alerts",
      count: counts.exception,
      sub: counts.exception > 0 ? "attention" : "clear",
      icon: ShieldAlert,
      iconBg: "var(--icon-rose-bg)",
      iconFg: "var(--icon-rose-fg)",
      iconBorder: "var(--icon-rose-border)",
    },
  ];

  return (
    <section
      aria-label="Shipment summary counts"
      className="dt-card dt-fade-up grid grid-cols-2 overflow-hidden sm:grid-cols-4"
    >
      {cells.map((cell, index) => {
        const Icon = cell.icon;
        const isSelected =
          selectedStatus === cell.key ||
          (cell.key === "in_transit" && selectedStatus === "out_for_delivery");

        return (
          <button
            key={cell.key}
            type="button"
            onClick={() => onSelectStatus(selectedStatus === cell.key ? "all" : cell.key)}
            className={cn(
              "group relative flex cursor-pointer items-center justify-between gap-2.5 border-border px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-muted/50",
              index < 2 && "border-b sm:border-b-0",
              index % 2 === 0 && "border-r",
              index === 1 && "sm:border-r",
              index === 2 && "sm:border-r",
              isSelected && "bg-muted/65"
            )}
          >
            {/* Subtle Colored Top Accent Bar on Active Filter */}
            <span
              className={cn(
                "pointer-events-none absolute inset-x-0 top-0 h-[2px] transition-opacity duration-200",
                isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-45"
              )}
              style={{ backgroundColor: cell.iconFg }}
              aria-hidden="true"
            />

            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded-[8px] border transition-transform duration-200 group-hover:scale-105"
                style={{
                  backgroundColor: cell.iconBg,
                  color: cell.iconFg,
                  borderColor: cell.iconBorder,
                }}
              >
                <Icon className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <span className="block truncate text-[0.65rem] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
                  {cell.label}
                </span>
                <span className="block truncate text-[0.64rem] text-muted-foreground/80">
                  {cell.sub}
                </span>
              </div>
            </div>

            <span className="dt-tabular shrink-0 text-[1.2rem] leading-none font-bold tracking-[-0.03em] text-foreground transition-transform duration-150 group-hover:scale-105">
              {cell.count}
            </span>
          </button>
        );
      })}
    </section>
  );
}
