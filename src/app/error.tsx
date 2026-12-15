"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

interface RootErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RootError({ error, reset }: RootErrorProps) {
  useEffect(() => {
    console.error("DelTrack route error:", error);
  }, [error]);

  return (
    <section className="dt-card mx-auto max-w-md p-6">
      <span
        className="dt-pill"
        style={{
          backgroundColor: "var(--tint-exception-bg)",
          color: "var(--tint-exception-sub)",
        }}
      >
        Error
      </span>
      <h2 className="mt-3 text-[1.1rem] font-semibold tracking-[-0.02em] text-foreground">
        Something went wrong
      </h2>
      <p className="mt-1 text-[0.84rem] text-muted-foreground">
        An unexpected error occurred while loading this view. Your shipments were not modified.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] bg-primary px-4 text-[0.84rem] font-medium text-primary-foreground transition-opacity hover:opacity-88"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        <span>Try Again</span>
      </button>
    </section>
  );
}
