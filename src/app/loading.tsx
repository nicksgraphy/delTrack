import { Skeleton } from "@/components/ui/skeleton";

export default function RootLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading DelTrack">
      <div className="flex gap-2.5">
        <Skeleton className="h-12 flex-1 rounded-[14px]" />
        <Skeleton className="size-12 rounded-[14px]" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-48 w-full rounded-[18px] lg:col-span-7" />
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <Skeleton className="h-[90px] rounded-[16px]" />
          <Skeleton className="h-[90px] rounded-[16px]" />
          <Skeleton className="h-[90px] rounded-[16px]" />
          <Skeleton className="h-[90px] rounded-[16px]" />
        </div>
      </div>

      <div className="space-y-2.5">
        <Skeleton className="h-[70px] w-full rounded-[16px]" />
        <Skeleton className="h-[70px] w-full rounded-[16px]" />
        <Skeleton className="h-[70px] w-full rounded-[16px]" />
      </div>
    </div>
  );
}
