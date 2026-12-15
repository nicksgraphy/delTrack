import { z } from "zod";
import { normalizeTrackingNumber } from "@/lib/carriers/detect";
import {
  CARRIER_CODES,
  SHIPMENT_SORT_OPTIONS,
  SHIPMENT_STATUSES,
} from "@/types/shipment";

export const shipmentStatusSchema = z.enum(SHIPMENT_STATUSES);
export const carrierCodeSchema = z.enum(CARRIER_CODES);
export const shipmentSortSchema = z.enum(SHIPMENT_SORT_OPTIONS);

export const trackingNumberSchema = z
  .string()
  .trim()
  .min(1, "Tracking number is required.")
  .refine(
    (val) => /^[A-Za-z0-9\s\-_#]+$/.test(val),
    "Tracking number can only contain letters, numbers, spaces, or hyphens."
  )
  .transform((val) => normalizeTrackingNumber(val))
  .refine(
    (normalized) => normalized.length >= 6,
    "Tracking number must be at least 6 characters."
  )
  .refine(
    (normalized) => normalized.length <= 40,
    "Tracking number must be 40 characters or fewer."
  );

export const shipmentTitleSchema = z
  .string()
  .trim()
  .max(80, "Package label must be 80 characters or fewer.")
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

export const createShipmentSchema = z.object({
  trackingNumber: trackingNumberSchema,
  carrierCode: carrierCodeSchema.optional(),
  title: shipmentTitleSchema,
});

export type CreateShipmentInput = z.input<typeof createShipmentSchema>;
export type ParsedCreateShipmentInput = z.output<typeof createShipmentSchema>;

export const updateShipmentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .max(80, "Package label must be 80 characters or fewer.")
      .nullable()
      .transform((val) => (val === "" ? null : val))
      .optional(),
    carrierCode: carrierCodeSchema.optional(),
    destinationLocation: z
      .string()
      .trim()
      .max(100, "Destination must be 100 characters or fewer.")
      .nullable()
      .transform((val) => (val === "" ? null : val))
      .optional(),
    isArchived: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.carrierCode !== undefined ||
      data.destinationLocation !== undefined ||
      data.isArchived !== undefined,
    {
      message: "Provide at least one field to update.",
    }
  );

export type UpdateShipmentInput = z.input<typeof updateShipmentSchema>;
export type ParsedUpdateShipmentInput = z.output<typeof updateShipmentSchema>;

export const detectCarrierRequestSchema = z.object({
  trackingNumber: z
    .string()
    .trim()
    .min(1, "Enter a tracking number to detect its carrier.")
    .max(64, "Tracking number is too long."),
});

export const shipmentQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  status: z.union([shipmentStatusSchema, z.literal("all")]).optional().default("all"),
  carrier: z.union([carrierCodeSchema, z.literal("all")]).optional().default("all"),
  archived: z
    .enum(["true", "false", "all"])
    .optional()
    .default("false"),
  sort: shipmentSortSchema.optional().default("updated_desc"),
});

export type ShipmentQueryInput = z.output<typeof shipmentQuerySchema>;

export function formatZodFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
