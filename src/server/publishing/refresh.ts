import "server-only";
import { serviceClient } from "../db/service";
import { adapters } from "../adapters/registry";
import { loadCredentials, saveCredentials } from "./credentials";
import { redact } from "../redact";

/** Refresh tokens expiring within 1 hour; mark the connection expired if refresh fails. */
export async function refreshExpiringConnections(): Promise<{ refreshed: number; expired: number }> {
  const db = serviceClient();
  const soon = new Date(Date.now() + 60 * 60_000).toISOString();
  const { data } = await db
    .from("connections")
    .select("id, platform_key")
    .eq("status", "active")
    .not("expires_at", "is", null)
    .lt("expires_at", soon);
  let refreshed = 0;
  let expired = 0;
  for (const c of data ?? []) {
    const adapter = adapters[c.platform_key as keyof typeof adapters];
    if (!adapter?.refreshCredentials) continue;
    try {
      const creds = await adapter.refreshCredentials(await loadCredentials(c.id));
      await saveCredentials(c.id, creds);
      await db.from("connections").update({ expires_at: String(creds.expiresAt), last_checked_at: new Date().toISOString(), last_error: null }).eq("id", c.id);
      refreshed++;
    } catch (err) {
      await db.from("connections").update({ status: "expired", last_error: redact(err instanceof Error ? err.message : "Refresh failed") }).eq("id", c.id);
      expired++;
    }
  }
  return { refreshed, expired };
}
