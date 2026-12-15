import {
  CircleCheckBig,
  Clock3,
  ClockAlert,
  Navigation,
  Tag,
  TriangleAlert,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SHIPMENT_STATUS_META, type ShipmentStatus } from "@/types/shipment";

const STATUS_ICON_MAP = {
  pending: {
    icon: Clock3,
    bg: "var(--muted)",
    fg: "var(--muted-foreground)",
    border: "var(--border)",
  },
  info_received: {
    icon: Tag,
    bg: "var(--icon-brand-bg)",
    fg: "var(--icon-brand-fg)",
    border: "var(--icon-brand-border)",
  },
  in_transit: {
    icon: Navigation,
    bg: "var(--icon-blue-bg)",
    fg: "var(--icon-blue-fg)",
    border: "var(--icon-blue-border)",
  },
  out_for_delivery: {
    icon: Truck,
    bg: "var(--icon-orange-bg)",
    fg: "var(--icon-orange-fg)",
    border: "var(--icon-orange-border)",
  },
  delivered: {
    icon: CircleCheckBig,
    bg: "var(--icon-green-bg)",
    fg: "var(--icon-green-fg)",
    border: "var(--icon-green-border)",
  },
  exception: {
    icon: TriangleAlert,
    bg: "var(--icon-rose-bg)",
    fg: "var(--icon-rose-fg)",
    border: "var(--icon-rose-border)",
  },
  expired: {
    icon: ClockAlert,
    bg: "var(--muted)",
    fg: "var(--muted-foreground)",
    border: "var(--border)",
  },
} as const;

const LIVE_PULSE_STATUSES = new Set<ShipmentStatus>([
  "in_transit",
  "out_for_delivery",
  "exception",
]);

interface StatusBadgeProps {
  status: ShipmentStatus;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({ status, showDot = true, className }: StatusBadgeProps) {
  const meta = SHIPMENT_STATUS_META[status];
  const pulse = LIVE_PULSE_STATUSES.has(status);

  return (
    <span
      className={cn("dt-pill border", className)}
      style={{
        backgroundColor: meta.bgVar,
        color: meta.subVar,
        borderColor: meta.borderVar,
      }}
    >
      {showDot && (
        <span className="relative flex size-2 items-center justify-center" aria-hidden="true">
          {pulse && (
            <span
              className="dt-live-ring absolute inset-0 rounded-full"
              style={{ backgroundColor: meta.dotVar }}
            />
          )}
          <span
            className="relative size-1.5 rounded-full"
            style={{ backgroundColor: meta.dotVar }}
          />
        </span>
      )}
      <span>{meta.label}</span>
    </span>
  );
}

interface StatusIconTileProps {
  status: ShipmentStatus;
  size?: "sm" | "md";
  highlight?: boolean;
  className?: string;
}

export function StatusIconTile({
  status,
  size = "md",
  highlight = false,
  className,
}: StatusIconTileProps) {
  const cfg = STATUS_ICON_MAP[status];
  const Icon = cfg.icon;

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center border shadow-2xs transition-transform duration-200",
        size === "sm" ? "size-8 rounded-[9px]" : "size-11 rounded-[12px]",
        highlight && "ring-2 ring-offset-2 ring-offset-card",
        className
      )}
      style={{
        backgroundColor: cfg.bg,
        color: cfg.fg,
        borderColor: cfg.border,
        ...(highlight ? { ["--tw-ring-color" as string]: cfg.fg } : {}),
      }}
    >
      <Icon
        className={size === "sm" ? "size-4" : "size-5"}
        strokeWidth={1.9}
        aria-hidden="true"
      />
    </span>
  );
}
