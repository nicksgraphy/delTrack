"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  PackageCheck,
  Clock,
  Moon,
  Sun,
  Monitor,
  UserRound,
  Check,
  Lock,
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
  { href: "/", label: "Overview", icon: Home },
  { href: "/history", label: "History", icon: Clock },
] as const;

const THEME_OPTIONS: readonly {
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}[] = [
  { value: "light", label: "Light mode", icon: Sun },
  { value: "system", label: "System theme", icon: Monitor },
  { value: "dark", label: "Dark mode", icon: Moon },
];

function HeaderInner() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, mounted, setTheme } = useDelTrackTheme();
  const { liveStatus } = useTrackingMode();

  // Keep /unlock completely clean without app navigation or controls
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
    <header className="mb-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
      {/* Brand */}
      <Link
        href="/"
        className="group flex items-center gap-2.5 justify-self-start text-foreground transition-opacity hover:opacity-90"
      >
        <span className="dt-brand-surface relative flex size-9 items-center justify-center rounded-[11px] border border-black/10 transition-transform duration-200 group-hover:scale-105">
          <PackageCheck className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div className="leading-tight">
          <span className="block text-[0.98rem] font-bold tracking-[-0.03em]">DELTRACK</span>
          <span className="hidden text-[0.64rem] tracking-[0.06em] text-muted-foreground uppercase sm:block">
            parcel radar
          </span>
        </div>
      </Link>

      {/* Segmented Icon-Only Nav */}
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
                "inline-flex size-8 items-center justify-center rounded-[9px] transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
            </Link>
          );
        })}
      </nav>

      {/* Profile / Settings Menu */}
      <div className="justify-self-end">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Profile and settings"
            title="Profile & Settings"
            className="relative flex size-9 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-card text-foreground shadow-2xs transition-all duration-150 hover:border-foreground/30 hover:bg-muted active:scale-95"
          >
            <UserRound className="size-4" aria-hidden="true" />
            {liveStatus?.supabaseConfigured && liveStatus.providerConfigured && (
              <span
                className="absolute top-1.5 right-1.5 size-1.5 rounded-full"
                style={{ backgroundColor: "var(--tint-delivered-dot)" }}
                aria-hidden="true"
              />
            )}
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={6} className="w-60 font-mono">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-[0.68rem] tracking-[0.05em] uppercase">
                Backend Status
              </DropdownMenuLabel>
              <div className="space-y-1 px-2 py-1 text-[0.7rem]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Supabase DB</span>
                  <span
                    className="font-semibold"
                    style={{
                      color: liveStatus?.supabaseConfigured
                        ? "var(--icon-green-fg)"
                        : "var(--muted-foreground)",
                    }}
                  >
                    {liveStatus?.supabaseConfigured ? "Connected" : "Not set"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Carrier API</span>
                  <span
                    className="font-semibold"
                    style={{
                      color: liveStatus?.providerConfigured
                        ? "var(--icon-green-fg)"
                        : "var(--icon-orange-fg)",
                    }}
                  >
                    {liveStatus?.providerConfigured
                      ? liveStatus.providerDisplayName
                      : "Not configured"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Passcode Lock</span>
                  <span
                    className="font-semibold"
                    style={{
                      color: liveStatus?.passcodeEnabled
                        ? "var(--icon-green-fg)"
                        : "var(--muted-foreground)",
                    }}
                  >
                    {liveStatus?.passcodeEnabled ? "Active" : "Off"}
                  </span>
                </div>
              </div>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-[0.68rem] tracking-[0.05em] uppercase">
                Appearance
              </DropdownMenuLabel>
              {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                <DropdownMenuItem
                  key={value}
                  onClick={() => setTheme(value)}
                  className="justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="size-3.5 text-muted-foreground" />
                    <span>{label}</span>
                  </span>
                  {mounted && theme === value && <Check className="size-3.5" />}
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
                    className="text-xs"
                  >
                    <Lock className="size-3.5" />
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
    <Suspense fallback={<div className="mb-5 h-9" />}>
      <HeaderInner />
    </Suspense>
  );
}
