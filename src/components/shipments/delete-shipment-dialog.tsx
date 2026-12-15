"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Shipment } from "@/types/shipment";

interface DeleteShipmentDialogProps {
  shipment: Shipment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (shipment: Shipment) => Promise<void> | void;
}

export function DeleteShipmentDialog({
  shipment,
  open,
  onOpenChange,
  onConfirm,
}: DeleteShipmentDialogProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (!shipment || submitting) return;
    setSubmitting(true);
    try {
      await onConfirm(shipment);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="font-mono">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-sm font-bold">
            <Trash2 className="size-4 text-destructive" aria-hidden="true" />
            <span>Delete shipment?</span>
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            This will permanently remove{" "}
            <span className="font-semibold text-foreground">
              {shipment?.title || shipment?.trackingNumber}
            </span>{" "}
            ({shipment?.carrierName} · #{shipment?.trackingNumber}).
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting} className="text-xs">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              void handleConfirm();
            }}
            disabled={submitting}
            className="bg-destructive text-white hover:bg-destructive/90 text-xs"
          >
            {submitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                <span>Deleting...</span>
              </>
            ) : (
              <span>Delete</span>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
