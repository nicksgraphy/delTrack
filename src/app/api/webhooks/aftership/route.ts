import { NextResponse } from "next/server";
import {
  findLiveShipmentByProviderOrTracking,
  syncLiveShipmentSnapshot,
} from "@/lib/db/shipments-repository";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";
import { mapAfterShipTrackingPayload } from "@/lib/tracking/adapters/aftership-provider";
import {
  extractAfterShipWebhookTracking,
  verifyAfterShipWebhookSignature,
} from "@/lib/tracking/webhook";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const webhookSecret = (process.env.AFTERSHIP_WEBHOOK_SECRET ?? "").trim();

    if (webhookSecret.length > 0) {
      const signature = request.headers.get("aftership-hmac-sha256");
      if (!verifyAfterShipWebhookSignature(rawBody, signature, webhookSecret)) {
        return NextResponse.json(
          { error: "Invalid webhook signature.", code: "INVALID_SIGNATURE" },
          { status: 401 }
        );
      }
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase is not configured.", code: "SUPABASE_NOT_CONFIGURED" },
        { status: 503 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON webhook payload.", code: "INVALID_JSON" },
        { status: 400 }
      );
    }

    const extracted = extractAfterShipWebhookTracking(parsed);
    if (!extracted) {
      return NextResponse.json(
        { received: true, updated: false, reason: "No tracking object in payload" },
        { status: 200 }
      );
    }

    const existing = await findLiveShipmentByProviderOrTracking(
      extracted.providerTrackingId,
      extracted.trackingNumber
    );

    if (!existing) {
      return NextResponse.json(
        { received: true, updated: false, reason: "Tracking not saved in DelTrack" },
        { status: 200 }
      );
    }

    const snapshot = mapAfterShipTrackingPayload(extracted.tracking);
    await syncLiveShipmentSnapshot(existing.id, snapshot);

    return NextResponse.json(
      {
        received: true,
        updated: true,
        shipmentId: existing.id,
        status: snapshot.status,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DelTrack AfterShip Webhook Error]", error);
    return NextResponse.json(
      { error: "Failed to process webhook.", code: "WEBHOOK_ERROR" },
      { status: 500 }
    );
  }
}
