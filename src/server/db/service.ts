import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { serverEnv } from "../env";

let cached: SupabaseClient<Database> | null = null;

/**
 * Service-role client. Bypasses RLS. Only the publishing worker, credential helpers
 * and storage signing use it. Never import this from a route handler directly.
 */
export function serviceClient(): SupabaseClient<Database> {
  if (!cached) {
    cached = createClient<Database>(serverEnv.supabaseUrl, serverEnv.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}
