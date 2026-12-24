import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading shipments">
      {/* Search + Add Shipment bar */}
      <div className="flex items-center gap-2.5">
        <Skeleton className="h-12 flex-1 rounded-[13px]" />
        <Skeleton className="h-12 w-36 rounded-[13px]" />
      </div>

      {/* Upcoming Hero Card */}
      <div className="dt-card overflow-hidden">
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-5 w-14 rounded-[6px]" />
              </div>
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-12 w-20 rounded-[10px]" />
          </div>
          <div className="grid grid-cols-4 gap-2 pt-2">
            <Skeleton className="h-5 w-full rounded-full" />
            <Skeleton className="h-5 w-full rounded-full" />
            <Skeleton className="h-5 w-full rounded-full" />
            <Skeleton className="h-5 w-full rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-border border-t border-border p-3.5">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="mx-3 h-9 w-24" />
          <Skeleton className="ml-auto h-9 w-24" />
        </div>
      </div>

      {/* Compact 4-Column Stat Strip */}
      <div className="dt-card grid grid-cols-2 divide-x divide-border overflow-hidden sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between p-3.5">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-8 rounded-[9px]" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-14" />
                <Skeleton className="h-3 w-12" />
              </div>
            </div>
            <Skeleton className="h-6 w-6" />
          </div>
        ))}
      </div>

      {/* Shipment Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-9 w-64 rounded-[12px]" />
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="dt-card flex h-[108px] items-center justify-between gap-4 px-4">
            <div className="flex items-center gap-3.5">
              <Skeleton className="size-11 rounded-[12px]" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-5 w-16 rounded-[7px]" />
                <Skeleton className="h-3.5 w-36" />
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Skeleton className="hidden h-4 w-16 sm:block" />
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShipmentDetailSkeleton() {
  return (
    <div className="mx-auto max-w-[760px] space-y-4" aria-busy="true" aria-label="Loading shipment details">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-28 rounded-full" />
            <Skeleton className="h-6 w-16 rounded-[7px]" />
          </div>
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="size-10 rounded-[12px]" />
      </div>

      <div className="dt-card grid grid-cols-3 divide-x divide-border overflow-hidden">
        <Skeleton className="h-12 rounded-none" />
        <Skeleton className="h-12 rounded-none" />
        <Skeleton className="h-12 rounded-none" />
      </div>

      <Skeleton className="h-14 w-full rounded-[14px]" />

      <div className="dt-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-8 w-20 rounded-[10px]" />
        </div>
        <Skeleton className="h-[260px] w-full rounded-none" />
        <div className="grid grid-cols-3 divide-x divide-border border-t border-border p-3.5">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="mx-3 h-9 w-24" />
          <Skeleton className="mx-3 h-9 w-24" />
        </div>
      </div>

      <Skeleton className="h-24 w-full rounded-[15px]" />

      <div className="dt-card space-y-4 p-5">
        <Skeleton className="h-4 w-36" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-start gap-3.5">
            <Skeleton className="h-9 w-[74px]" />
            <Skeleton className="size-8 rounded-[9px]" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HistorySkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading shipment history">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-[12px]" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <Skeleton className="h-10 w-28 rounded-[11px]" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-11 w-full rounded-[12px] sm:max-w-sm" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-56 rounded-[12px]" />
          <Skeleton className="h-10 w-36 rounded-[12px]" />
        </div>
      </div>

      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="dt-card flex h-[108px] items-center justify-between gap-4 px-4">
            <div className="flex items-center gap-3.5">
              <Skeleton className="size-11 rounded-[12px]" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-5 w-16 rounded-[7px]" />
                <Skeleton className="h-3.5 w-36" />
              </div>
            </div>
            <Skeleton className="h-7 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
