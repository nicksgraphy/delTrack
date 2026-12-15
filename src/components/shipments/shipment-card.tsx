"use client";

import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  CalendarClock,
  ChevronRight,
  MapPin,
  MoreHorizontal,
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
import { TrackingProgress } from "@/components/shipments/tracking-progress";
import { formatEtaShort } from "@/lib/format";
import type { Shipment } from "@/types/shipment";

interface ShipmentCardProps {
  shipment: Shipment;
  onRefresh?: (shipment: Shipment) => void;
  onToggleArchive?: (shipment: Shipment) => void;
  onRequestDelete?: (shipment: Shipment) => void;
}

export function ShipmentCard({
  shipment,
  onRefresh,
  onToggleArchive,
  onRequestDelete,
}: ShipmentCardProps) {
  const etaText =
    shipment.status === "delivered"
      ? formatEtaShort(shipment.deliveredAt ?? shipment.updatedAt)
      : formatEtaShort(shipment.estimatedDeliveryAt);

  return (
    <div className="dt-card-interactive dt-fade-up group flex items-center justify-between gap-2.5 px-4 py-3.5">
      {/* Main Clickable Shipment Link */}
      <Link
        href={`/shipments/${shipment.id}`}
        className="flex min-w-0 flex-1 items-center gap-3.5"
      >
        <StatusIconTile
          status={shipment.status}
          className="group-hover:scale-105"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[0.86rem] font-semibold tracking-[-0.02em] text-foreground">
              {shipment.title || `#${shipment.trackingNumber}`}
            </span>
            <CarrierBadge
              carrierCode={shipment.carrierCode}
              carrierName={shipment.carrierName}
            />
            {shipment.title && (
              <span className="hidden text-[0.71rem] text-muted-foreground sm:inline">
                #{shipment.trackingNumber}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.71rem] text-muted-foreground">
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0 opacity-75" aria-hidden="true" />
              {shipment.originLocation && shipment.destinationLocation ? (
                <span className="inline-flex min-w-0 items-center gap-1 truncate">
                  <span className="truncate">{shipment.originLocation}</span>
                  <ArrowRight className="size-2.5 shrink-0 opacity-60" aria-hidden="true" />
                  <span className="truncate">{shipment.destinationLocation}</span>
                </span>
              ) : (
                <span className="truncate">
                  {shipment.destinationLocation
                    ? `To ${shipment.destinationLocation}`
                    : shipment.originLocation
                      ? `From ${shipment.originLocation}`
                      : shipment.statusDetail || "Awaiting carrier scan"}
                </span>
              )}
            </span>

            <TrackingProgress
              status={shipment.status}
              variant="compact"
              className="hidden md:inline-flex"
            />
          </div>
        </div>
      </Link>

      {/* Right Status + ETA + Quick Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <span className="dt-tabular hidden items-center gap-1 text-[0.71rem] text-muted-foreground sm:inline-flex">
          <CalendarClock className="size-3 opacity-70" aria-hidden="true" />
          {etaText}
        </span>

        <StatusBadge status={shipment.status} />

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${shipment.title || shipment.trackingNumber}`}
            className="flex size-8 cursor-pointer items-center justify-center rounded-[9px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={4} className="w-48 font-mono">
            <DropdownMenuGroup>
              {onRefresh && (
                <DropdownMenuItem onClick={() => onRefresh(shipment)} className="text-xs">
                  <RefreshCw className="size-3.5" />
                  <span>Refresh status</span>
                </DropdownMenuItem>
              )}

              {onToggleArchive && (
                <DropdownMenuItem onClick={() => onToggleArchive(shipment)} className="text-xs">
                  {shipment.isArchived ? (
                    <>
                      <ArchiveRestore className="size-3.5" />
                      <span>Restore to active</span>
                    </>
                  ) : (
                    <>
                      <Archive className="size-3.5" />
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
                    className="text-xs"
                  >
                    <Trash2 className="size-3.5" />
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
          className="hidden size-7 items-center justify-center rounded-[8px] text-muted-foreground transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-foreground sm:flex"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
