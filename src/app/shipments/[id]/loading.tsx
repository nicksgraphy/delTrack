import { Skeleton } from "@/components/ui/skeleton";

export default function ShipmentDetailLoading() {
  return (
    <div className="mx-auto max-w-[740px] space-y-4" aria-busy="true">
      <Skeleton className="h-16 w-full rounded-[15px]" />
      <Skeleton className="h-12 w-full rounded-[15px]" />
      <Skeleton className="h-14 w-full rounded-[15px]" />
      <Skeleton className="h-[290px] w-full rounded-[15px]" />
      <Skeleton className="h-56 w-full rounded-[15px]" />
    </div>
  );
}
