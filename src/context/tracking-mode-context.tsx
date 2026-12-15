"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  createShipmentSchema,
  updateShipmentSchema,
  type CreateShipmentInput,
  type UpdateShipmentInput,
} from "@/lib/validation/shipment-schema";
import type { Shipment, TrackingMode } from "@/types/shipment";

export interface LiveBackendStatus {
  supabaseConfigured: boolean;
  providerId: string;
  providerDisplayName: string;
  providerConfigured: boolean;
  passcodeEnabled?: boolean;
  webhookConfigured?: boolean;
}

export interface AddShipmentResult {
  shipment: Shipment;
  syncWarning?: string | null;
}

export interface RefreshShipmentResult {
  shipment: Shipment | null;
  synced: boolean;
  message?: string;
}

interface TrackingModeContextValue {
  mode: TrackingMode;
  hydrated: boolean;
  shipments: Shipment[];
  loading: boolean;
  syncingAll: boolean;
  error: string | null;
  liveStatus: LiveBackendStatus | null;
  reloadShipments: () => Promise<void>;
  syncAllShipments: () => Promise<void>;
  getShipmentById: (id: string) => Shipment | undefined;
  addShipment: (input: CreateShipmentInput) => Promise<AddShipmentResult>;
  updateShipment: (id: string, input: UpdateShipmentInput) => Promise<Shipment | null>;
  deleteShipment: (id: string) => Promise<boolean>;
  refreshShipment: (id: string) => Promise<RefreshShipmentResult>;
}

const TrackingModeContext = createContext<TrackingModeContextValue | null>(null);

async function parseApiJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : null) ?? `Unable to complete request (HTTP ${response.status}).`;
    throw new Error(message);
  }
  return data as T;
}

export function TrackingModeProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [hydrated, setHydrated] = useState(false);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<LiveBackendStatus | null>(null);

  const syncAllShipments = useCallback(async () => {
    setSyncingAll(true);
    try {
      const response = await fetch("/api/shipments/sync-all", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) return;
      const payload = (await response.json()) as {
        shipments?: Shipment[];
        meta?: LiveBackendStatus;
      };
      if (Array.isArray(payload.shipments)) {
        setShipments(payload.shipments);
      }
      if (payload.meta) {
        setLiveStatus(payload.meta);
      }
    } catch {
      // Background carrier refresh errors should not wipe already-loaded shipments
    } finally {
      setSyncingAll(false);
    }
  }, []);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/shipments?archived=all", {
        cache: "no-store",
      });
      const payload = await parseApiJson<{
        shipments: Shipment[];
        meta?: LiveBackendStatus;
      }>(response);
      setShipments(payload.shipments ?? []);
      if (payload.meta) {
        setLiveStatus(payload.meta);
      }
      setLoading(false);

      // Immediately refresh active shipments from carriers so pull-to-refresh always fetches live data
      if (payload.meta?.providerConfigured && (payload.shipments?.length ?? 0) > 0) {
        await syncAllShipments();
      }
    } catch (err) {
      setShipments([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your shipments right now. Please try again."
      );
      setLoading(false);
    }
  }, [syncAllShipments]);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      // Skip initial data fetch while on the /unlock screen
      if (typeof window !== "undefined" && window.location.pathname === "/unlock") {
        setHydrated(true);
        setLoading(false);
        return;
      }

      if (cancelled) return;
      setHydrated(true);
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/shipments?archived=all", { cache: "no-store" });
        const payload = await parseApiJson<{
          shipments: Shipment[];
          meta?: LiveBackendStatus;
        }>(response);
        if (cancelled) return;
        setShipments(payload.shipments ?? []);
        if (payload.meta) {
          setLiveStatus(payload.meta);
        }
        setLoading(false);

        // Automatically sync all active shipments from carrier every time the app opens
        const hasActiveToSync = (payload.shipments ?? []).some(
          (s) => !s.isArchived && s.status !== "delivered" && s.status !== "expired"
        );
        if (payload.meta?.providerConfigured && hasActiveToSync) {
          setSyncingAll(true);
          try {
            const syncRes = await fetch("/api/shipments/sync-all", {
              method: "POST",
              cache: "no-store",
            });
            if (!cancelled && syncRes.ok) {
              const syncPayload = (await syncRes.json()) as {
                shipments?: Shipment[];
                meta?: LiveBackendStatus;
              };
              if (!cancelled && Array.isArray(syncPayload.shipments)) {
                setShipments(syncPayload.shipments);
              }
              if (!cancelled && syncPayload.meta) {
                setLiveStatus(syncPayload.meta);
              }
            }
          } catch {
            // Keep initial loaded shipments cleanly if background carrier sync times out
          } finally {
            if (!cancelled) setSyncingAll(false);
          }
        }
      } catch (err) {
        if (cancelled) return;
        setShipments([]);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your shipments right now. Please try again."
        );
        setLoading(false);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const getShipmentById = useCallback(
    (id: string) => shipments.find((item) => item.id === id),
    [shipments]
  );

  const addShipment = useCallback(async (rawInput: CreateShipmentInput): Promise<AddShipmentResult> => {
    const parsed = createShipmentSchema.parse(rawInput);

    const response = await fetch("/api/shipments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    });
    const payload = await parseApiJson<{
      shipment: Shipment;
      syncWarning?: string | null;
      meta?: LiveBackendStatus;
    }>(response);
    if (payload.meta) {
      setLiveStatus(payload.meta);
    }
    setShipments((prev) => [payload.shipment, ...prev]);
    return {
      shipment: payload.shipment,
      syncWarning: payload.syncWarning ?? null,
    };
  }, []);

  const updateShipment = useCallback(
    async (id: string, rawInput: UpdateShipmentInput): Promise<Shipment | null> => {
      const parsed = updateShipmentSchema.parse(rawInput);

      const response = await fetch(`/api/shipments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const payload = await parseApiJson<{ shipment: Shipment }>(response);
      setShipments((prev) => prev.map((s) => (s.id === id ? payload.shipment : s)));
      return payload.shipment;
    },
    []
  );

  const deleteShipment = useCallback(async (id: string): Promise<boolean> => {
    const response = await fetch(`/api/shipments/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await parseApiJson<{ deleted: boolean }>(response);
    setShipments((prev) => prev.filter((s) => s.id !== id));
    return true;
  }, []);

  const refreshShipment = useCallback(async (id: string): Promise<RefreshShipmentResult> => {
    const response = await fetch(`/api/shipments/${encodeURIComponent(id)}/refresh`, {
      method: "POST",
    });
    const payload = await parseApiJson<{
      shipment: Shipment;
      synced: boolean;
      message?: string;
      meta?: LiveBackendStatus;
    }>(response);
    if (payload.meta) {
      setLiveStatus(payload.meta);
    }
    setShipments((prev) => prev.map((s) => (s.id === id ? payload.shipment : s)));
    return {
      shipment: payload.shipment,
      synced: payload.synced,
      message: payload.message,
    };
  }, []);

  return (
    <TrackingModeContext.Provider
      value={{
        mode: "live",
        hydrated,
        shipments,
        loading,
        syncingAll,
        error,
        liveStatus,
        reloadShipments: loadShipments,
        syncAllShipments,
        getShipmentById,
        addShipment,
        updateShipment,
        deleteShipment,
        refreshShipment,
      }}
    >
      {children}
    </TrackingModeContext.Provider>
  );
}

export function useTrackingMode() {
  const ctx = useContext(TrackingModeContext);
  if (!ctx) {
    throw new Error("useTrackingMode must be used inside TrackingModeProvider.");
  }
  return ctx;
}
