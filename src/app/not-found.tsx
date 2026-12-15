import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <section className="dt-card mx-auto max-w-md p-6">
      <span
        className="dt-pill"
        style={{
          backgroundColor: "var(--tint-pending-bg)",
          color: "var(--tint-pending-sub)",
        }}
      >
        404
      </span>
      <h2 className="mt-3 text-[1.1rem] font-semibold tracking-[-0.02em] text-foreground">
        Shipment or page not found
      </h2>
      <p className="mt-1 text-[0.84rem] text-muted-foreground">
        The tracking record you requested does not exist or may have been deleted.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-[12px] bg-primary px-4 text-[0.84rem] font-medium text-primary-foreground transition-opacity hover:opacity-88"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>Back to Overview</span>
      </Link>
    </section>
  );
}
