import { NextResponse } from "next/server";
import {
  buildLiveStatusMeta,
  handleApiError,
  readJsonBody,
} from "@/lib/api/route-helpers";
import { SupabaseNotConfiguredError } from "@/lib/db/mappers";
import {
  deleteLiveShipment,
  getLiveShipmentById,
  updateLiveShipment,
} from "@/lib/db/shipments-repository";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";
import { updateShipmentSchema } from "@/lib/validation/shipment-schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    if (!isSupabaseConfigured()) {
      throw new SupabaseNotConfiguredError();
    }

    const { id } = await context.params;
    const shipment = await getLiveShipmentById(id);

    if (!shipment) {
      return NextResponse.json(
        { error: "Shipment not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        shipment,
        meta: buildLiveStatusMeta(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const body = await readJsonBody(request);
    const parsed = updateShipmentSchema.parse(body);

    if (!isSupabaseConfigured()) {
      throw new SupabaseNotConfiguredError();
    }

    const { id } = await context.params;
    const shipment = await updateLiveShipment(id, parsed);

    if (!shipment) {
      return NextResponse.json(
        { error: "Shipment not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ shipment }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    if (!isSupabaseConfigured()) {
      throw new SupabaseNotConfiguredError();
    }

    const { id } = await context.params;
    const deleted = await deleteLiveShipment(id);

    if (!deleted) {
      return NextResponse.json(
        { error: "Shipment not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
