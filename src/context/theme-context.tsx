"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  mounted: boolean;
  setTheme: (theme: ThemePreference) => void;
  cycleTheme: () => void;
}

const STORAGE_KEY = "deltrack-theme";

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  mounted: false,
  setTheme: () => {},
  cycleTheme: () => {},
});

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyResolvedTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.classList.toggle("dark", resolved === "dark");
}

function resolvePreference(pref: ThemePreference): ResolvedTheme {
  return pref === "system" ? getSystemTheme() : pref;
}

export function ThemeProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const pref: ThemePreference =
      saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
    const resolved = resolvePreference(pref);

    applyResolvedTheme(resolved);
    // Sync client React state once with saved/system theme after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setThemeState(pref);
    setResolvedTheme(resolved);
    setMounted(true);
  }, []);

  // React to OS theme changes live when preference is "system"
  useEffect(() => {
    if (!mounted || theme !== "system") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      const nextResolved: ResolvedTheme = mediaQuery.matches ? "dark" : "light";
      applyResolvedTheme(nextResolved);
      setResolvedTheme(nextResolved);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [mounted, theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    const resolved = resolvePreference(next);
    setThemeState(next);
    setResolvedTheme(resolved);
    applyResolvedTheme(resolved);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemePreference =
        prev === "light" ? "system" : prev === "system" ? "dark" : "light";
      const resolved = resolvePreference(next);
      setResolvedTheme(resolved);
      applyResolvedTheme(resolved);
      window.localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, mounted, setTheme, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useDelTrackTheme() {
  return useContext(ThemeContext);
}
