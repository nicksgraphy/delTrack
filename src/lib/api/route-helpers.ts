import "server-only";

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { isPasscodeEnabled } from "@/lib/auth/passcode";
import { DuplicateShipmentError, SupabaseNotConfiguredError } from "@/lib/db/mappers";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";
import { TrackingProviderError } from "@/lib/tracking/provider";
import { getLiveTrackingConfigStatus } from "@/lib/tracking/registry";
import { formatZodFieldErrors } from "@/lib/validation/shipment-schema";

export interface LiveApiMeta {
  supabaseConfigured: boolean;
  providerId: string;
  providerDisplayName: string;
  providerConfigured: boolean;
  passcodeEnabled: boolean;
  webhookConfigured: boolean;
}

export function buildLiveStatusMeta(): LiveApiMeta {
  const trackingConfig = getLiveTrackingConfigStatus();
  return {
    supabaseConfigured: isSupabaseConfigured(),
    providerId: trackingConfig.providerId,
    providerDisplayName: trackingConfig.displayName,
    providerConfigured: trackingConfig.configured,
    passcodeEnabled: isPasscodeEnabled(),
    webhookConfigured: (process.env.AFTERSHIP_WEBHOOK_SECRET ?? "").trim().length > 0,
  };
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new SyntaxError("Invalid JSON request body.");
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof SyntaxError) {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        code: "INVALID_JSON",
      },
      { status: 400 }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted validation errors.",
        code: "VALIDATION_ERROR",
        fieldErrors: formatZodFieldErrors(error),
      },
      { status: 400 }
    );
  }

  if (error instanceof SupabaseNotConfiguredError) {
    return NextResponse.json(
      {
        error: error.message,
        code: "SUPABASE_NOT_CONFIGURED",
        meta: buildLiveStatusMeta(),
      },
      { status: 503 }
    );
  }

  if (error instanceof DuplicateShipmentError) {
    return NextResponse.json(
      {
        error: error.message,
        code: "DUPLICATE_SHIPMENT",
      },
      { status: 409 }
    );
  }

  if (error instanceof TrackingProviderError) {
    return NextResponse.json(
      {
        error: error.message,
        code: "TRACKING_PROVIDER_ERROR",
        providerId: error.providerId,
      },
      { status: error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 502 }
    );
  }

  console.error("[DelTrack API Error]", error);
  return NextResponse.json(
    {
      error: "An unexpected server error occurred.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
