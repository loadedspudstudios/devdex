import { createClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const admin = () => createClient(url, serviceKey, { auth: { persistSession: false } });

/** Create a confirmed user and sign in through the real /auth/callback page (token_hash flow). */
export async function signIn(page: Page, email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@devdex.test`) {
  const a = admin();
  await a.auth.admin.createUser({ email, email_confirm: true });
  const { data, error } = await a.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) throw error ?? new Error("No magic link token");
  await page.goto(`/auth/callback?token_hash=${data.properties.hashed_token}&type=magiclink`);
  await page.waitForURL((u) => u.pathname === "/", { timeout: 30_000 });
  await page.getByRole("navigation", { name: "Screens" }).waitFor({ timeout: 30_000 });
  return email;
}
