"use client";

import { useState } from "react";
import { AlertCircle, Loader2, PencilLine } from "lucide-react";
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
import {
  formatZodFieldErrors,
  updateShipmentSchema,
} from "@/lib/validation/shipment-schema";
import type { CarrierCode, Shipment } from "@/types/shipment";

interface EditShipmentDialogProps {
  shipment: Shipment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (updated: Shipment) => void;
}

interface EditShipmentFormProps {
  shipment: Shipment;
  onClose: () => void;
  onSaved?: (updated: Shipment) => void;
}

function EditShipmentForm({ shipment, onClose, onSaved }: EditShipmentFormProps) {
  const { updateShipment } = useTrackingMode();

  const [title, setTitle] = useState(shipment.title ?? "");
  const [carrierCode, setCarrierCode] = useState<CarrierCode>(shipment.carrierCode);
  const [destinationLocation, setDestinationLocation] = useState(
    shipment.destinationLocation ?? ""
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedCarrier = getCarrierByCode(carrierCode);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    setFieldErrors({});
    setFormError(null);

    const validation = updateShipmentSchema.safeParse({
      title,
      carrierCode,
      destinationLocation,
    });

    if (!validation.success) {
      setFieldErrors(formatZodFieldErrors(validation.error));
      return;
    }

    setSaving(true);
    try {
      const updated = await updateShipment(shipment.id, {
        title: validation.data.title,
        carrierCode: validation.data.carrierCode,
        destinationLocation: validation.data.destinationLocation,
      });

      if (updated) {
        toast.success(`Updated ${updated.title || `#${updated.trackingNumber}`}`);
        onSaved?.(updated);
      }
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save changes. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Tracking Number (Read-only reference) */}
      <div className="rounded-[11px] border border-border bg-muted/40 px-3.5 py-2.5">
        <span className="block text-[0.72rem] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
          Tracking Number
        </span>
        <span className="mt-0.5 block truncate text-[0.88rem] font-semibold text-foreground">
          #{shipment.trackingNumber}
        </span>
      </div>

      {/* Package Name */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="edit-title" className="text-[0.8rem] font-semibold uppercase">
            Package Name
          </Label>
          <span className="dt-tabular text-[0.74rem] text-muted-foreground">
            {title.length}/80
          </span>
        </div>
        <Input
          id="edit-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          placeholder="e.g. Gap Pants, Mechanical Keyboard"
          autoFocus
          className="h-11 rounded-[11px] text-[0.9rem]"
        />
        {fieldErrors.title && (
          <p className="text-[0.78rem] text-destructive">{fieldErrors.title}</p>
        )}
      </div>

      {/* Carrier */}
      <div className="space-y-2">
        <Label htmlFor="edit-carrier" className="text-[0.8rem] font-semibold uppercase">
          Carrier
        </Label>
        <Select
          value={carrierCode}
          onValueChange={(val) => {
            if (val) setCarrierCode(val as CarrierCode);
          }}
        >
          <SelectTrigger
            id="edit-carrier"
            className="h-11 w-full rounded-[11px] bg-background text-[0.88rem]"
          >
            <SelectValue>{selectedCarrier.name}</SelectValue>
          </SelectTrigger>
          <SelectContent className="font-mono text-sm">
            {CARRIERS.map((carrier) => (
              <SelectItem key={carrier.code} value={carrier.code}>
                {carrier.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Destination */}
      <div className="space-y-2">
        <Label htmlFor="edit-destination" className="text-[0.8rem] font-semibold uppercase">
          Destination <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="edit-destination"
          value={destinationLocation}
          onChange={(e) => setDestinationLocation(e.target.value)}
          maxLength={100}
          placeholder="e.g. Austin, TX"
          className="h-11 rounded-[11px] text-[0.9rem]"
        />
        {fieldErrors.destinationLocation && (
          <p className="text-[0.78rem] text-destructive">{fieldErrors.destinationLocation}</p>
        )}
      </div>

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
          disabled={saving}
          className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-card px-4 text-[0.84rem] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-primary px-5 text-[0.84rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88 disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Saving...</span>
            </>
          ) : (
            <span>Save Changes</span>
          )}
        </button>
      </DialogFooter>
    </form>
  );
}

export function EditShipmentDialog({
  shipment,
  open,
  onOpenChange,
  onSaved,
}: EditShipmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
              <PencilLine className="size-4" aria-hidden="true" />
            </span>
            <span>Edit Shipment</span>
          </DialogTitle>
          <DialogDescription className="text-[0.82rem] leading-relaxed">
            Update the package name, carrier, or destination city.
          </DialogDescription>
        </DialogHeader>

        {open && shipment && (
          <EditShipmentForm
            key={shipment.id}
            shipment={shipment}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
