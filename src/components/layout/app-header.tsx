"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  CircleUserRound,
  Clock4,
  Home,
  Lock,
  Monitor,
  Moon,
  PackageCheck,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { useDelTrackTheme, type ThemePreference } from "@/context/theme-context";
import { useTrackingMode } from "@/context/tracking-mode-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/history", label: "History", icon: Clock4 },
] as const;

const THEME_OPTIONS: readonly {
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
  { value: "dark", label: "Dark", icon: Moon },
];

function HeaderInner() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, mounted, setTheme } = useDelTrackTheme();
  const { liveStatus } = useTrackingMode();

  if (pathname === "/unlock") {
    return null;
  }

  const handleLockApp = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("DelTrack locked.");
      router.replace("/unlock");
      router.refresh();
    } catch {
      toast.error("Unable to lock right now.");
    }
  };

  return (
    <header className="mb-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      {/* Brand */}
      <Link
        href="/"
        className="group flex items-center gap-2.5 justify-self-start text-foreground transition-opacity hover:opacity-90"
      >
        <span className="dt-brand-surface flex size-10 items-center justify-center rounded-[12px] border border-black/10 transition-transform duration-200 group-hover:scale-105">
          <PackageCheck className="size-5" strokeWidth={2.1} aria-hidden="true" />
        </span>
        <span className="text-[1.12rem] font-bold tracking-[-0.03em]">DELTRACK</span>
      </Link>

      {/* Centered Segmented Icon-Only Nav */}
      <nav aria-label="Main navigation" className="dt-segmented inline-flex justify-self-center">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/"
              ? pathname === "/" || pathname.startsWith("/shipments/")
              : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              title={label}
              className={cn(
                "inline-flex size-9 items-center justify-center rounded-[9px] transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            </Link>
          );
        })}
      </nav>

      {/* Profile / Settings Menu (Client-Ready — no dev status) */}
      <div className="justify-self-end">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Settings"
            title="Settings"
            className="flex size-10 cursor-pointer items-center justify-center rounded-[12px] border border-border bg-card text-foreground shadow-2xs transition-all duration-150 hover:border-foreground/30 hover:bg-muted active:scale-95"
          >
            <CircleUserRound className="size-[19px]" strokeWidth={1.9} aria-hidden="true" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={6} className="w-52 font-mono">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-semibold tracking-[0.04em] uppercase">
                Appearance
              </DropdownMenuLabel>
              {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                <DropdownMenuItem
                  key={value}
                  onClick={() => setTheme(value)}
                  className="justify-between py-2 text-[0.82rem]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="size-4 text-muted-foreground" />
                    <span>{label}</span>
                  </span>
                  {mounted && theme === value && <Check className="size-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>

            {liveStatus?.passcodeEnabled && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={handleLockApp}
                    className="py-2 text-[0.82rem]"
                  >
                    <Lock className="size-4" />
                    <span>Lock App</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export function AppHeader() {
  return (
    <Suspense fallback={<div className="mb-6 h-10" />}>
      <HeaderInner />
    </Suspense>
  );
}
