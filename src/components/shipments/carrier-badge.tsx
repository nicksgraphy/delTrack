import { Building2, Globe, Package2, Send, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CarrierCode } from "@/types/shipment";

interface CarrierStyle {
  bg: string;
  fg: string;
  border: string;
  icon: typeof Truck;
}

const CARRIER_STYLES: Record<CarrierCode, CarrierStyle> = {
  ups: {
    bg: "var(--icon-brand-bg)",
    fg: "var(--icon-brand-fg)",
    border: "var(--icon-brand-border)",
    icon: Truck,
  },
  usps: {
    bg: "var(--icon-blue-bg)",
    fg: "var(--icon-blue-fg)",
    border: "var(--icon-blue-border)",
    icon: Send,
  },
  fedex: {
    bg: "var(--icon-violet-bg)",
    fg: "var(--icon-violet-fg)",
    border: "var(--icon-violet-border)",
    icon: Package2,
  },
  dhl: {
    bg: "var(--icon-orange-bg)",
    fg: "var(--icon-orange-fg)",
    border: "var(--icon-orange-border)",
    icon: Globe,
  },
  amazon: {
    bg: "var(--icon-brand-bg)",
    fg: "var(--icon-brand-fg)",
    border: "var(--icon-brand-border)",
    icon: Package2,
  },
  ontrac: {
    bg: "var(--icon-teal-bg)",
    fg: "var(--icon-teal-fg)",
    border: "var(--icon-teal-border)",
    icon: Truck,
  },
  lasership: {
    bg: "var(--icon-teal-bg)",
    fg: "var(--icon-teal-fg)",
    border: "var(--icon-teal-border)",
    icon: Truck,
  },
  canada_post: {
    bg: "var(--icon-rose-bg)",
    fg: "var(--icon-rose-fg)",
    border: "var(--icon-rose-border)",
    icon: Send,
  },
  royal_mail: {
    bg: "var(--icon-rose-bg)",
    fg: "var(--icon-rose-fg)",
    border: "var(--icon-rose-border)",
    icon: Globe,
  },
  other: {
    bg: "var(--muted)",
    fg: "var(--muted-foreground)",
    border: "var(--border)",
    icon: Building2,
  },
};

interface CarrierBadgeProps {
  carrierCode: CarrierCode;
  carrierName: string;
  className?: string;
}

export function CarrierBadge({ carrierCode, carrierName, className }: CarrierBadgeProps) {
  const style = CARRIER_STYLES[carrierCode] ?? CARRIER_STYLES.other;
  const Icon = style.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[6px] border px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-[0.02em]",
        className
      )}
      style={{
        backgroundColor: style.bg,
        color: style.fg,
        borderColor: style.border,
      }}
    >
      <Icon className="size-2.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span>{carrierName}</span>
    </span>
  );
}
