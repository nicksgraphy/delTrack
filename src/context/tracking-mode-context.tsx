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
  error: string | null;
  liveStatus: LiveBackendStatus | null;
  reloadShipments: () => Promise<void>;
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
        : null) ?? `Request failed (HTTP ${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export function TrackingModeProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [hydrated, setHydrated] = useState(false);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<LiveBackendStatus | null>(null);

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
    } catch (err) {
      setShipments([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load shipments. Verify your Supabase configuration."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      fetch("/api/status", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { meta?: LiveBackendStatus } | null) => {
          if (!cancelled && json?.meta) {
            setLiveStatus(json.meta);
          }
        })
        .catch(() => {
          // Non-fatal metadata check
        });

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
      } catch (err) {
        if (cancelled) return;
        setShipments([]);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load shipments. Verify your Supabase configuration."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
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
        error,
        liveStatus,
        reloadShipments: loadShipments,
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
