import { Box, Globe2, Mail, Package, Truck } from "lucide-react";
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
    icon: Mail,
  },
  fedex: {
    bg: "var(--icon-violet-bg)",
    fg: "var(--icon-violet-fg)",
    border: "var(--icon-violet-border)",
    icon: Package,
  },
  dhl: {
    bg: "var(--icon-orange-bg)",
    fg: "var(--icon-orange-fg)",
    border: "var(--icon-orange-border)",
    icon: Globe2,
  },
  amazon: {
    bg: "var(--icon-brand-bg)",
    fg: "var(--icon-brand-fg)",
    border: "var(--icon-brand-border)",
    icon: Box,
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
    icon: Mail,
  },
  royal_mail: {
    bg: "var(--icon-rose-bg)",
    fg: "var(--icon-rose-fg)",
    border: "var(--icon-rose-border)",
    icon: Globe2,
  },
  other: {
    bg: "var(--muted)",
    fg: "var(--muted-foreground)",
    border: "var(--border)",
    icon: Box,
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
        "inline-flex shrink-0 items-center gap-1.5 rounded-[7px] border px-2 py-0.5 text-[0.74rem] font-semibold tracking-[0.01em]",
        className
      )}
      style={{
        backgroundColor: style.bg,
        color: style.fg,
        borderColor: style.border,
      }}
    >
      <Icon className="size-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
      <span>{carrierName}</span>
    </span>
  );
}
