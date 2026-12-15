"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, PackageCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

function UnlockForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || !passcode.trim()) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode, next: nextPath }),
      });

      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; redirectTo?: string; error?: string }
        | null;

      if (!response.ok || !data?.ok) {
        setError(data?.error || "Incorrect passcode.");
        setPasscode("");
        return;
      }

      router.replace(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Network error while unlocking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[68vh] max-w-sm flex-col items-center justify-center">
      <section className="dt-card dt-fade-up w-full overflow-hidden">
        {/* Yellow-to-orange branded lock banner */}
        <div className="dt-brand-surface dt-brand-grid flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-[#111113] text-[#fde047]">
              <PackageCheck className="size-5" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-[0.95rem] font-bold tracking-[-0.03em]">DELTRACK</span>
              <span className="block text-[0.64rem] font-semibold tracking-[0.06em] uppercase opacity-75">
                Personal Access
              </span>
            </div>
          </div>
          <Lock className="size-4 opacity-80" aria-hidden="true" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <h1 className="text-[1.08rem] font-bold text-foreground">Unlock your shipments</h1>
            <p className="mt-1 text-[0.84rem] leading-relaxed text-muted-foreground">
              Enter your personal passcode. This device will stay signed in for 30 days.
            </p>
          </div>

          <div className="relative">
            <Input
              type={showPasscode ? "text" : "password"}
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter passcode..."
              autoFocus
              autoComplete="current-password"
              aria-label="Personal passcode"
              aria-invalid={Boolean(error)}
              className="h-11 rounded-[12px] pr-10 font-mono text-[0.92rem]"
            />
            <button
              type="button"
              onClick={() => setShowPasscode((prev) => !prev)}
              aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
              className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {showPasscode ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-[10px] border px-3 py-2.5 text-[0.82rem]"
              style={{
                backgroundColor: "var(--tint-exception-bg)",
                borderColor: "var(--tint-exception-border)",
                color: "var(--tint-exception-sub)",
              }}
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !passcode.trim()}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-primary text-[0.86rem] font-semibold text-primary-foreground transition-opacity hover:opacity-88 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Unlocking...</span>
              </>
            ) : (
              <span>UNLOCK</span>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}

export default function UnlockPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[68vh] max-w-sm items-center justify-center">
          <Skeleton className="h-72 w-full rounded-[16px]" />
        </div>
      }
    >
      <UnlockForm />
    </Suspense>
  );
}
