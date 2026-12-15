import { NextResponse } from "next/server";
import { handleApiError, readJsonBody } from "@/lib/api/route-helpers";
import { detectCarrier } from "@/lib/carriers/detect";
import { detectCarrierRequestSchema } from "@/lib/validation/shipment-schema";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const { trackingNumber } = detectCarrierRequestSchema.parse(body);
    const result = detectCarrier(trackingNumber);

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
