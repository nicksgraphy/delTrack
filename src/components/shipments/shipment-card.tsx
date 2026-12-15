"use client";

import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  CalendarClock,
  ChevronRight,
  MapPin,
  MoreHorizontal,
  PencilLine,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CarrierBadge } from "@/components/shipments/carrier-badge";
import { StatusBadge, StatusIconTile } from "@/components/shipments/status-badge";
import { formatEtaShort, getCurrentPackageLocation } from "@/lib/format";
import type { Shipment } from "@/types/shipment";

interface ShipmentCardProps {
  shipment: Shipment;
  onEdit?: (shipment: Shipment) => void;
  onRefresh?: (shipment: Shipment) => void;
  onToggleArchive?: (shipment: Shipment) => void;
  onRequestDelete?: (shipment: Shipment) => void;
}

export function ShipmentCard({
  shipment,
  onEdit,
  onRefresh,
  onToggleArchive,
  onRequestDelete,
}: ShipmentCardProps) {
  const etaText =
    shipment.status === "delivered"
      ? formatEtaShort(shipment.deliveredAt ?? shipment.updatedAt)
      : formatEtaShort(shipment.estimatedDeliveryAt);

  const currentLocation = getCurrentPackageLocation(shipment);

  return (
    <div className="dt-card-interactive dt-fade-up group flex h-[90px] items-center justify-between gap-3 px-4">
      {/* Main Clickable Link — Strict 2-Line Structure for Uniform Heights Across Every Row */}
      <Link
        href={`/shipments/${shipment.id}`}
        className="flex min-w-0 flex-1 items-center gap-3.5"
      >
        <StatusIconTile status={shipment.status} className="group-hover:scale-105" />

        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Line 1: Package Name on its own line */}
          <p className="truncate text-[0.98rem] leading-tight font-bold tracking-[-0.02em] text-foreground">
            {shipment.title || `#${shipment.trackingNumber}`}
          </p>

          {/* Line 2: Carrier Badge + Current Package Location ONLY */}
          <div className="flex min-w-0 items-center gap-2 text-[0.8rem] text-muted-foreground">
            <CarrierBadge
              carrierCode={shipment.carrierCode}
              carrierName={shipment.carrierName}
            />
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              <MapPin className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
              <span className="truncate font-medium">{currentLocation}</span>
            </span>
          </div>
        </div>
      </Link>

      {/* Right Status + ETA + Quick Actions */}
      <div className="flex shrink-0 items-center gap-2.5">
        <span className="dt-tabular hidden items-center gap-1.5 text-[0.8rem] text-muted-foreground sm:inline-flex">
          <CalendarClock className="size-3.5 opacity-75" aria-hidden="true" />
          {etaText}
        </span>

        <StatusBadge status={shipment.status} />

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${shipment.title || shipment.trackingNumber}`}
            className="flex size-9 cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <MoreHorizontal className="size-[18px]" aria-hidden="true" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={4} className="w-52 font-mono">
            <DropdownMenuGroup>
              {onEdit && (
                <DropdownMenuItem onClick={() => onEdit(shipment)} className="py-2 text-[0.82rem]">
                  <PencilLine className="size-4" />
                  <span>Edit shipment</span>
                </DropdownMenuItem>
              )}

              {onRefresh && (
                <DropdownMenuItem
                  onClick={() => onRefresh(shipment)}
                  className="py-2 text-[0.82rem]"
                >
                  <RefreshCw className="size-4" />
                  <span>Refresh status</span>
                </DropdownMenuItem>
              )}

              {onToggleArchive && (
                <DropdownMenuItem
                  onClick={() => onToggleArchive(shipment)}
                  className="py-2 text-[0.82rem]"
                >
                  {shipment.isArchived ? (
                    <>
                      <ArchiveRestore className="size-4" />
                      <span>Restore to active</span>
                    </>
                  ) : (
                    <>
                      <Archive className="size-4" />
                      <span>Move to history</span>
                    </>
                  )}
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>

            {onRequestDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onRequestDelete(shipment)}
                    className="py-2 text-[0.82rem]"
                  >
                    <Trash2 className="size-4" />
                    <span>Delete shipment</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <Link
          href={`/shipments/${shipment.id}`}
          aria-label={`Inspect ${shipment.title || shipment.trackingNumber}`}
          className="hidden size-8 items-center justify-center rounded-[9px] text-muted-foreground transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-foreground sm:flex"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
