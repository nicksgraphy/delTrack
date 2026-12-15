import {
  ArrowUpRight,
  CircleCheckBig,
  Clock3,
  MapPin,
  Navigation,
  Route,
  Tag,
  TriangleAlert,
  Truck,
  Warehouse,
} from "lucide-react";
import {
  formatCarrierMessage,
  formatCheckpointDate,
  formatCheckpointLocation,
  formatCheckpointTime,
  formatRelativeTime,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ShipmentStatus, TrackingEvent } from "@/types/shipment";

interface TrackingTimelineProps {
  events: readonly TrackingEvent[];
}

function getCheckpointVisual(event: TrackingEvent) {
  const msg = event.message.toLowerCase();

  if (event.status === "delivered" || msg.includes("delivered")) {
    return {
      icon: CircleCheckBig,
      bg: "var(--icon-green-bg)",
      fg: "var(--icon-green-fg)",
      border: "var(--icon-green-border)",
    };
  }
  if (event.status === "out_for_delivery" || msg.includes("out for delivery")) {
    return {
      icon: Truck,
      bg: "var(--icon-orange-bg)",
      fg: "var(--icon-orange-fg)",
      border: "var(--icon-orange-border)",
    };
  }
  if (event.status === "exception" || msg.includes("delay") || msg.includes("exception")) {
    return {
      icon: TriangleAlert,
      bg: "var(--icon-rose-bg)",
      fg: "var(--icon-rose-fg)",
      border: "var(--icon-rose-border)",
    };
  }
  if (event.status === "info_received" || msg.includes("label")) {
    return {
      icon: Tag,
      bg: "var(--icon-brand-bg)",
      fg: "var(--icon-brand-fg)",
      border: "var(--icon-brand-border)",
    };
  }
  if (msg.includes("arrived") || (msg.includes("facility") && !msg.includes("departed"))) {
    return {
      icon: Warehouse,
      bg: "var(--icon-blue-bg)",
      fg: "var(--icon-blue-fg)",
      border: "var(--icon-blue-border)",
    };
  }
  if (msg.includes("departed")) {
    return {
      icon: ArrowUpRight,
      bg: "var(--icon-teal-bg)",
      fg: "var(--icon-teal-fg)",
      border: "var(--icon-teal-border)",
    };
  }

  const fallbackByStatus: Record<ShipmentStatus, { bg: string; fg: string; border: string }> = {
    pending: { bg: "var(--muted)", fg: "var(--muted-foreground)", border: "var(--border)" },
    info_received: {
      bg: "var(--icon-brand-bg)",
      fg: "var(--icon-brand-fg)",
      border: "var(--icon-brand-border)",
    },
    in_transit: {
      bg: "var(--icon-blue-bg)",
      fg: "var(--icon-blue-fg)",
      border: "var(--icon-blue-border)",
    },
    out_for_delivery: {
      bg: "var(--icon-orange-bg)",
      fg: "var(--icon-orange-fg)",
      border: "var(--icon-orange-border)",
    },
    delivered: {
      bg: "var(--icon-green-bg)",
      fg: "var(--icon-green-fg)",
      border: "var(--icon-green-border)",
    },
    exception: {
      bg: "var(--icon-rose-bg)",
      fg: "var(--icon-rose-fg)",
      border: "var(--icon-rose-border)",
    },
    expired: { bg: "var(--muted)", fg: "var(--muted-foreground)", border: "var(--border)" },
  };

  return {
    icon: Navigation,
    ...fallbackByStatus[event.status],
  };
}

export function TrackingTimeline({ events }: TrackingTimelineProps) {
  return (
    <section className="dt-card dt-fade-up p-5" aria-label="Tracking event timeline">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[0.86rem] font-semibold text-muted-foreground">
          <Route className="size-4" style={{ color: "var(--icon-brand-fg)" }} aria-hidden="true" />
          Tracking Events
        </span>
        <span className="dt-tabular rounded-[7px] bg-muted px-2.5 py-0.5 text-[0.76rem] font-semibold text-muted-foreground">
          {events.length} {events.length === 1 ? "scan" : "scans"}
        </span>
      </div>

      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-border py-9 text-center">
          <Clock3 className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="text-[0.9rem] font-semibold text-foreground">No carrier scans yet</p>
          <p className="max-w-xs text-[0.82rem] leading-relaxed text-muted-foreground">
            Tracking events will appear here as soon as the carrier scans this package.
          </p>
        </div>
      ) : (
        <div className="space-y-0">
          {events.map((event, index) => {
            const isFirst = index === 0;
            const isLast = index === events.length - 1;
            const visual = getCheckpointVisual(event);
            const Icon = visual.icon;

            return (
              <div key={event.id} className="flex items-stretch gap-3.5">
                {/* Date & Time Column */}
                <div className="w-[82px] shrink-0 pt-1 pb-5">
                  <p
                    className={cn(
                      "dt-tabular text-[0.8rem] font-semibold",
                      isFirst ? "text-foreground" : "text-foreground/85"
                    )}
                  >
                    {formatCheckpointDate(event.occurredAt)}
                  </p>
                  <p className="dt-tabular mt-0.5 text-[0.74rem] text-muted-foreground">
                    {formatCheckpointTime(event.occurredAt)}
                  </p>
                </div>

                {/* Vertical Track + Semantic Icon Node */}
                <div className="relative flex flex-col items-center">
                  <span
                    className={cn(
                      "relative flex size-8 shrink-0 items-center justify-center rounded-[10px] border transition-transform duration-200",
                      isFirst && "scale-105"
                    )}
                    style={{
                      backgroundColor: visual.bg,
                      color: visual.fg,
                      borderColor: visual.border,
                    }}
                  >
                    {isFirst && (
                      <span
                        className="dt-live-ring pointer-events-none absolute -inset-0.5 rounded-[11px] border"
                        style={{ borderColor: visual.fg }}
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="size-4" strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  {!isLast && <span className="my-1.5 w-px flex-1 bg-border" aria-hidden="true" />}
                </div>

                {/* Event Content */}
                <div className="min-w-0 flex-1 pb-5">
                  <div
                    className={cn(
                      "rounded-[11px] transition-colors",
                      isFirst && "border border-border/80 bg-muted/45 px-3.5 py-2.5"
                    )}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[0.9rem] font-semibold leading-snug text-foreground">
                        {formatCarrierMessage(event.message)}
                      </p>
                      <span className="dt-tabular text-[0.75rem] text-muted-foreground">
                        {formatRelativeTime(event.occurredAt)}
                      </span>
                    </div>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[0.82rem] text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                      <span>{formatCheckpointLocation(event.location)}</span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
