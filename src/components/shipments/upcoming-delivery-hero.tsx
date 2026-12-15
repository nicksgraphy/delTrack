import Link from "next/link";
import { ArrowUpRight, CalendarClock, Flag, MapPin, Navigation } from "lucide-react";
import { TrackingProgress } from "@/components/shipments/tracking-progress";
import {
  formatCarrierMessage,
  formatEtaFull,
  getCurrentPackageLocation,
  getDestinationPackageLocation,
} from "@/lib/format";
import { SHIPMENT_STATUS_META, type Shipment } from "@/types/shipment";

function MinimalDeliveryVanIcon() {
  return (
    <svg
      width="82"
      height="50"
      viewBox="0 0 84 52"
      fill="none"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-300 group-hover:translate-x-0.5"
    >
      <g className="dt-van-dash">
        <rect x="2" y="16" width="9" height="3" rx="1.5" fill="#111113" />
        <rect x="5" y="24" width="6" height="3" rx="1.5" fill="#111113" />
      </g>
      <g className="dt-van-body">
        <path
          d="M16 10H54V18H67L75 26V38H16V10Z"
          fill="#FFFFFF"
          stroke="#111113"
          strokeWidth="3"
          strokeLinejoin="miter"
        />
        <path d="M54 18V38" stroke="#111113" strokeWidth="3" />
        <path
          d="M58 21H65.5L70.5 26H58V21Z"
          fill="#FEF3C7"
          stroke="#111113"
          strokeWidth="2.2"
          strokeLinejoin="miter"
        />
        <path d="M24 27L30 19H35L29 27H24Z" fill="#FB923C" />
        <path d="M35 27L41 19H46L40 27H35Z" fill="#FBBF24" />
        <rect x="72" y="30" width="4" height="3.5" fill="#F97316" />
      </g>
      <line x1="12" y1="43" x2="78" y2="43" stroke="#111113" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="29" cy="39" r="5.5" fill="#111113" stroke="#111113" strokeWidth="2" />
      <circle cx="29" cy="39" r="2" fill="#FFFFFF" />
      <circle cx="62" cy="39" r="5.5" fill="#111113" stroke="#111113" strokeWidth="2" />
      <circle cx="62" cy="39" r="2" fill="#FFFFFF" />
    </svg>
  );
}

interface UpcomingDeliveryHeroProps {
  shipment: Shipment;
}

export function UpcomingDeliveryHero({ shipment }: UpcomingDeliveryHeroProps) {
  const statusMeta = SHIPMENT_STATUS_META[shipment.status];
  const hasTitle = Boolean(shipment.title && shipment.title.trim().length > 0);
  const currentLoc = getCurrentPackageLocation(shipment);
  const destinationLoc = getDestinationPackageLocation(shipment);
  const statusDetail = formatCarrierMessage(shipment.statusDetail);

  return (
    <Link
      href={`/shipments/${shipment.id}`}
      className="dt-brand-surface dt-fade-up group block overflow-hidden rounded-[18px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
    >
      <div className="dt-brand-grid p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2.5">
            {/* Eyebrow Row */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold"
                style={{ color: "var(--brand-muted)" }}
              >
                <Navigation className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
                Upcoming delivery
              </span>
              <span
                className="rounded-[7px] px-2.5 py-0.5 text-[0.74rem] font-bold"
                style={{
                  backgroundColor: "var(--brand-fg)",
                  color: "#fde047",
                }}
              >
                {shipment.carrierName}
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-0.5 text-[0.72rem] font-semibold"
                style={{
                  backgroundColor: "rgba(17,17,19,0.11)",
                  color: "var(--brand-fg)",
                }}
              >
                <span className="size-1.5 rounded-full bg-[#111113]" aria-hidden="true" />
                {statusMeta.label}
              </span>
            </div>

            {/* Package Headline */}
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[1.45rem] leading-tight font-bold tracking-[-0.03em] sm:text-[1.65rem]">
                {hasTitle ? shipment.title : `#${shipment.trackingNumber}`}
              </h1>
              <ArrowUpRight
                className="size-5 shrink-0 opacity-60 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                aria-hidden="true"
              />
            </div>

            {/* Tracking Number & Status Detail */}
            <div className="space-y-0.5 text-[0.84rem]">
              {hasTitle && (
                <p className="font-semibold tracking-[-0.01em] opacity-85">
                  #{shipment.trackingNumber}
                </p>
              )}
              {statusDetail && (
                <p className="font-medium" style={{ color: "var(--brand-muted)" }}>
                  {statusDetail}
                </p>
              )}
            </div>
          </div>

          <MinimalDeliveryVanIcon />
        </div>

        <TrackingProgress status={shipment.status} variant="hero" className="mt-5" />
      </div>

      {/* Segmented 3-Column Footer */}
      <div
        className="grid grid-cols-3 divide-x text-[0.82rem]"
        style={{
          borderTop: "1px solid rgba(17,17,19,0.12)",
          backgroundColor: "rgba(17,17,19,0.055)",
        }}
      >
        <div className="px-4 py-3" style={{ borderColor: "rgba(17,17,19,0.12)" }}>
          <span
            className="flex h-4 items-center gap-1.5 text-[0.74rem] leading-none font-semibold"
            style={{ color: "var(--brand-muted)" }}
          >
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Current</span>
          </span>
          <span className="mt-1.5 block truncate font-bold">{currentLoc}</span>
        </div>
        <div className="px-4 py-3" style={{ borderColor: "rgba(17,17,19,0.12)" }}>
          <span
            className="flex h-4 items-center gap-1.5 text-[0.74rem] leading-none font-semibold"
            style={{ color: "var(--brand-muted)" }}
          >
            <Flag className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Destination</span>
          </span>
          <span className="mt-1.5 block truncate font-semibold">
            {destinationLoc || "Pending"}
          </span>
        </div>
        <div className="px-4 py-3 text-right" style={{ borderColor: "rgba(17,17,19,0.12)" }}>
          <span
            className="flex h-4 items-center justify-end gap-1.5 text-[0.74rem] leading-none font-semibold"
            style={{ color: "var(--brand-muted)" }}
          >
            <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Arrival</span>
          </span>
          <span className="dt-tabular mt-1.5 block truncate font-bold">
            {formatEtaFull(shipment.estimatedDeliveryAt)}
          </span>
        </div>
      </div>
    </Link>
  );
}
