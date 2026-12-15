import { cn } from "@/lib/utils";
import { SHIPMENT_STATUS_META, type ShipmentStatus } from "@/types/shipment";

const STAGES = ["Label", "Transit", "Out", "Delivered"] as const;

interface TrackingProgressProps {
  status: ShipmentStatus;
  variant?: "compact" | "hero" | "detailed";
  className?: string;
}

export function TrackingProgress({
  status,
  variant = "compact",
  className,
}: TrackingProgressProps) {
  const meta = SHIPMENT_STATUS_META[status];
  const activeStep = meta.progressStep;
  const isMoving =
    status === "in_transit" || status === "out_for_delivery" || status === "info_received";

  if (variant === "compact") {
    return (
      <span
        className={cn("inline-flex items-center gap-1", className)}
        aria-label={`Progress: ${meta.label}`}
      >
        {STAGES.map((stage, index) => {
          const isCurrentActive = isMoving && index === activeStep - 1;
          return (
            <span
              key={stage}
              className={cn(
                "h-[4px] w-4 rounded-full transition-colors duration-300",
                isCurrentActive && "dt-seg-active"
              )}
              style={{
                backgroundColor: index < activeStep ? meta.dotVar : "var(--border)",
              }}
            />
          );
        })}
      </span>
    );
  }

  if (variant === "hero") {
    return (
      <div className={cn("grid grid-cols-4 gap-2", className)}>
        {STAGES.map((stage, index) => {
          const isCurrentActive = isMoving && index === activeStep - 1;
          return (
            <div key={stage}>
              <div
                className={cn(
                  "h-[5px] rounded-full transition-colors duration-300",
                  isCurrentActive && "dt-seg-active"
                )}
                style={{
                  backgroundColor: index < activeStep ? "var(--brand-fg)" : "var(--brand-track)",
                }}
              />
              <span
                className="mt-1.5 block text-[0.74rem] font-semibold uppercase"
                style={{
                  color: index < activeStep ? "var(--brand-fg)" : "var(--brand-muted)",
                }}
              >
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between text-[0.82rem]">
        <span className="font-semibold tracking-[0.04em] text-muted-foreground uppercase">
          Delivery Progress
        </span>
        <span className="dt-tabular font-semibold text-foreground">
          {status === "exception" ? "Attention Needed" : `${activeStep} / 4`}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2.5">
        {STAGES.map((stage, index) => {
          const isCurrentActive = isMoving && index === activeStep - 1;
          return (
            <div key={stage}>
              <div
                className={cn(
                  "h-2 rounded-full transition-colors duration-300",
                  isCurrentActive && "dt-seg-active"
                )}
                style={{
                  backgroundColor: index < activeStep ? meta.dotVar : "var(--muted)",
                }}
              />
              <span className="mt-2 block truncate text-[0.74rem] font-medium text-muted-foreground uppercase">
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
