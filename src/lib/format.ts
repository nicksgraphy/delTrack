import type { Shipment } from "@/types/shipment";

function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  return new Date(ts);
}

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatEtaShort(iso: string | null | undefined, now = new Date()): string {
  const date = parseDate(iso);
  if (!date) return "TBD";

  if (isSameLocalDay(date, now)) {
    return "Today";
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (isSameLocalDay(date, tomorrow)) {
    return "Tomorrow";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatEtaFull(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return "Pending estimate";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatCheckpointDate(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return "—";

  return date
    .toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
    })
    .toUpperCase();
}

export function formatCheckpointTime(iso: string | null | undefined): string {
  const date = parseDate(iso);
  if (!date) return "—";

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(iso: string | null | undefined, now = new Date()): string {
  const date = parseDate(iso);
  if (!date) return "—";

  const diffMs = now.getTime() - date.getTime();
  const absSec = Math.round(Math.abs(diffMs) / 1000);

  if (absSec < 60) return "just now";
  const absMin = Math.round(absSec / 60);
  if (absMin < 60) return `${absMin}m ago`;
  const absHr = Math.round(absMin / 60);
  if (absHr < 24) return `${absHr}h ago`;
  const absDays = Math.round(absHr / 24);
  if (absDays < 30) return `${absDays}d ago`;

  return formatEtaFull(iso);
}

export function getShipmentRouteText(shipment: Shipment): string {
  if (shipment.originLocation && shipment.destinationLocation) {
    return `${shipment.originLocation} → ${shipment.destinationLocation}`;
  }
  if (shipment.destinationLocation) {
    return `To ${shipment.destinationLocation}`;
  }
  if (shipment.originLocation) {
    return `From ${shipment.originLocation}`;
  }
  return shipment.statusDetail || "Awaiting carrier scan";
}
