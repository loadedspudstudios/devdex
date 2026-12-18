import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { serverEnv } from "../env";

export type Db = SupabaseClient<Database>;

/** A Supabase client that acts as the signed-in user, so RLS applies to every query. */
export function userClient(accessToken: string): Db {
  return createClient<Database>(serverEnv.supabaseUrl, serverEnv.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
