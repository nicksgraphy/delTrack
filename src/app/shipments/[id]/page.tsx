import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ShipmentDetailView } from "@/components/shipments/shipment-detail-view";

interface ShipmentDetailPageProps {
  params: Promise<{ id: string }>;
}

async function ShipmentDetailLoader({ params }: ShipmentDetailPageProps) {
  const { id } = await params;
  return <ShipmentDetailView shipmentId={id} />;
}

export default function ShipmentDetailPage({ params }: ShipmentDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[740px] space-y-4">
          <Skeleton className="h-16 w-full rounded-[15px]" />
          <Skeleton className="h-14 w-full rounded-[15px]" />
          <Skeleton className="h-[290px] w-full rounded-[15px]" />
          <Skeleton className="h-56 w-full rounded-[15px]" />
        </div>
      }
    >
      <ShipmentDetailLoader params={params} />
    </Suspense>
  );
}
