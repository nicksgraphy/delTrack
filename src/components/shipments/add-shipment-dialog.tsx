"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  PackagePlus,
  Radio,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTrackingMode } from "@/context/tracking-mode-context";
import { CARRIERS, getCarrierByCode } from "@/lib/carriers/catalog";
import { detectCarrier } from "@/lib/carriers/detect";
import {
  createShipmentSchema,
  formatZodFieldErrors,
} from "@/lib/validation/shipment-schema";
import type { CarrierCode } from "@/types/shipment";

interface AddShipmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTrackingNumber?: string;
}

const SYNC_LOADING_STEPS = [
  "Registering package with carrier...",
  "Fetching latest tracking scans...",
  "Preparing delivery timeline & map...",
] as const;

interface AddShipmentFormProps {
  initialTrackingNumber: string;
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
}

function AddShipmentForm({
  initialTrackingNumber,
  onClose,
  onBusyChange,
}: AddShipmentFormProps) {
  const router = useRouter();
  const { addShipment } = useTrackingMode();

  const [trackingNumber, setTrackingNumber] = useState(initialTrackingNumber.trim());
  const [carrierOverride, setCarrierOverride] = useState<CarrierCode | null>(null);
  const [title, setTitle] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  // Cycle reassuring status messages while waiting for live carrier scans
  useEffect(() => {
    if (!submitting) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev < SYNC_LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 2600);
    return () => window.clearInterval(timer);
  }, [submitting]);

  const detection = useMemo(() => detectCarrier(trackingNumber), [trackingNumber]);

  const resolvedCarrierCode: CarrierCode =
    carrierOverride ?? detection.detected?.carrierCode ?? "other";
  const resolvedCarrier = getCarrierByCode(resolvedCarrierCode);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setFieldErrors({});
    setFormError(null);

    const validation = createShipmentSchema.safeParse({
      trackingNumber,
      carrierCode: resolvedCarrierCode,
      title,
    });

    if (!validation.success) {
      setFieldErrors(formatZodFieldErrors(validation.error));
      return;
    }

    setStepIdx(0);
    setSubmitting(true);
    onBusyChange(true);
    try {
      const { shipment: created, syncWarning } = await addShipment({
        trackingNumber: validation.data.trackingNumber,
        carrierCode: resolvedCarrierCode,
        title: validation.data.title ?? undefined,
      });

      const statusText = created.status.replaceAll("_", " ");
      const description = syncWarning
        ? syncWarning
        : `${created.carrierName} · ${statusText}`;

      toast.success(`Added ${created.title || `#${created.trackingNumber}`}`, {
        description,
        action: {
          label: "View",
          onClick: () => router.push(`/shipments/${created.id}`),
        },
      });
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not add shipment. Please try again."
      );
    } finally {
      setSubmitting(false);
      onBusyChange(false);
    }
  };

  // Dedicated Live Lookup Loading Screen while waiting for latest carrier scans
  if (submitting) {
    return (
      <div className="flex flex-col items-center justify-center space-y-5 py-8 text-center">
        <div className="relative flex size-16 items-center justify-center">
          <span
            className="dt-live-ring absolute inset-0 rounded-2xl"
            style={{ backgroundColor: "var(--brand-solid)" }}
            aria-hidden="true"
          />
          <span className="dt-brand-surface relative flex size-16 items-center justify-center rounded-2xl border border-black/10">
            <Radio className="size-7" strokeWidth={2} aria-hidden="true" />
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-[0.98rem] font-bold text-foreground">
            Getting latest tracking updates
          </p>
          <p className="text-[0.82rem] text-muted-foreground">
            {SYNC_LOADING_STEPS[stepIdx]}
          </p>
        </div>

        <div className="w-full max-w-xs space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            {SYNC_LOADING_STEPS.map((_, idx) => (
              <span
                key={idx}
                className="h-1.5 rounded-full transition-colors duration-300"
                style={{
                  backgroundColor:
                    idx <= stepIdx ? "var(--brand-solid)" : "var(--muted)",
                }}
              />
            ))}
          </div>
          <p className="text-[0.74rem] text-muted-foreground">
            {resolvedCarrier.name} · #{detection.normalizedTrackingNumber || trackingNumber}
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Tracking Number Input + Live Carrier Detection */}
      <div className="space-y-2">
        <Label htmlFor="tracking-number" className="text-[0.8rem] font-semibold uppercase">
          Tracking Number <span className="text-destructive">*</span>
        </Label>

        <Input
          id="tracking-number"
          name="trackingNumber"
          value={trackingNumber}
          onChange={(e) => {
            setTrackingNumber(e.target.value);
            if (fieldErrors.trackingNumber) {
              setFieldErrors((prev) => {
                const next = { ...prev };
                delete next.trackingNumber;
                return next;
              });
            }
            if (formError) setFormError(null);
          }}
          placeholder="e.g. 1Z999AA10123456784"
          autoComplete="off"
          autoFocus
          aria-invalid={Boolean(fieldErrors.trackingNumber)}
          className="h-11 rounded-[11px] font-mono text-[0.9rem]"
        />

        {fieldErrors.trackingNumber ? (
          <p className="flex items-center gap-1.5 text-[0.8rem] text-destructive">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{fieldErrors.trackingNumber}</span>
          </p>
        ) : detection.detected ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-[0.78rem]"
            style={{
              backgroundColor:
                detection.detected.confidence === "high"
                  ? "var(--tint-delivered-bg)"
                  : "var(--tint-ofd-bg)",
              borderColor:
                detection.detected.confidence === "high"
                  ? "var(--tint-delivered-border)"
                  : "var(--tint-ofd-border)",
              color:
                detection.detected.confidence === "high"
                  ? "var(--tint-delivered-sub)"
                  : "var(--tint-ofd-sub)",
            }}
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              {detection.detected.confidence === "high" ? (
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <Sparkles className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                Detected: <strong>{detection.detected.carrierName}</strong>
              </span>
            </span>
            {carrierOverride && carrierOverride !== detection.detected.carrierCode && (
              <button
                type="button"
                onClick={() => setCarrierOverride(null)}
                className="cursor-pointer underline underline-offset-2"
              >
                Use detected
              </button>
            )}
          </div>
        ) : detection.normalizedTrackingNumber.length >= 6 ? (
          <p className="text-[0.78rem] text-muted-foreground">
            Carrier not detected automatically — pick one below.
          </p>
        ) : null}
      </div>

      {/* Carrier Select */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="carrier-select" className="text-[0.8rem] font-semibold uppercase">
            Carrier
          </Label>
          <span className="text-[0.74rem] text-muted-foreground">
            {carrierOverride
              ? "Manual selection"
              : detection.detected
                ? "Auto-selected"
                : "Choose carrier"}
          </span>
        </div>

        <Select
          value={resolvedCarrierCode}
          onValueChange={(val) => {
            if (val) setCarrierOverride(val as CarrierCode);
          }}
        >
          <SelectTrigger
            id="carrier-select"
            className="h-11 w-full rounded-[11px] bg-background text-[0.88rem]"
          >
            <SelectValue>{resolvedCarrier.name}</SelectValue>
          </SelectTrigger>
          <SelectContent className="font-mono text-sm">
            {CARRIERS.map((carrier) => (
              <SelectItem key={carrier.code} value={carrier.code}>
                {carrier.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <p className="text-[0.74rem] text-muted-foreground">{resolvedCarrier.formatHint}</p>
      </div>

      {/* Optional Friendly Label */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="shipment-title" className="text-[0.8rem] font-semibold uppercase">
            Package Name <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <span className="dt-tabular text-[0.72rem] text-muted-foreground">
            {title.length}/80
          </span>
        </div>

        <Input
          id="shipment-title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          placeholder="e.g. Gap Pants, Running Shoes"
          className="h-11 rounded-[11px] text-[0.9rem]"
        />

        {fieldErrors.title && (
          <p className="text-[0.78rem] text-destructive">{fieldErrors.title}</p>
        )}
      </div>

      {/* Submission Error Banner */}
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[11px] border px-3.5 py-2.5 text-[0.8rem]"
          style={{
            backgroundColor: "var(--tint-exception-bg)",
            borderColor: "var(--tint-exception-border)",
            color: "var(--tint-exception-sub)",
          }}
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <DialogFooter className="gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-card px-4 text-[0.84rem] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-primary px-5 text-[0.84rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88 disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Fetching...</span>
            </>
          ) : (
            <span>Add Shipment</span>
          )}
        </button>
      </DialogFooter>
    </form>
  );
}

export function AddShipmentDialog({
  open,
  onOpenChange,
  initialTrackingNumber = "",
}: AddShipmentDialogProps) {
  const [busy, setBusy] = useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent className="font-mono sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-[1.05rem] font-bold">
            <span
              className="flex size-8 items-center justify-center rounded-[9px]"
              style={{
                backgroundColor: "var(--icon-brand-bg)",
                color: "var(--icon-brand-fg)",
              }}
            >
              <PackagePlus className="size-4" aria-hidden="true" />
            </span>
            <span>Add Shipment</span>
          </DialogTitle>

          <DialogDescription className="text-[0.82rem] leading-relaxed">
            {busy
              ? "Please wait while we pull the latest tracking info from the carrier."
              : "Enter a tracking number to auto-detect the carrier and pull live status."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <AddShipmentForm
            key={initialTrackingNumber}
            initialTrackingNumber={initialTrackingNumber}
            onClose={() => onOpenChange(false)}
            onBusyChange={setBusy}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
