import { Suspense } from "react";
import { ShipmentDetailSkeleton } from "@/components/shipments/page-skeletons";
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
    <Suspense fallback={<ShipmentDetailSkeleton />}>
      <ShipmentDetailLoader params={params} />
    </Suspense>
  );
}
