import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SupabaseNotConfiguredError } from "@/lib/db/mappers";

let cachedClient: SupabaseClient | null = null;
let cachedSignature = "";

function readSupabaseEnv() {
  const url = (process.env.SUPABASE_URL ?? "").trim();
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SECRET_KEY ??
    ""
  ).trim();
  return { url, serviceRoleKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, serviceRoleKey } = readSupabaseEnv();
  return url.length > 0 && serviceRoleKey.length > 0;
}

/**
 * Returns a server-only Supabase client configured with the service role key.
 * Never imported by Client Components (`server-only` enforced at build time).
 */
export function getSupabaseServerClient(): SupabaseClient {
  const { url, serviceRoleKey } = readSupabaseEnv();
  if (!url || !serviceRoleKey) {
    throw new SupabaseNotConfiguredError();
  }

  const signature = `${url}::${serviceRoleKey.slice(0, 8)}`;
  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedSignature = signature;
  }

  return cachedClient;
}
