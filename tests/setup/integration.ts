import { existsSync } from "node:fs";
import { vi } from "vitest";

vi.mock("server-only", () => ({}));
// Local keys come from .env.local (written from `supabase start` output) or from CI env.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://127.0.0.1:54321";
process.env.DEVDEX_ENC_KEY_V1 ??= Buffer.alloc(32, 7).toString("base64");
process.env.OAUTH_STATE_SECRET ??= "integration-test-state-secret-0123456789";
