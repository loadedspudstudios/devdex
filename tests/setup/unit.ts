import { vi } from "vitest";

// "server-only" throws outside a React Server environment; tests import server modules directly.
vi.mock("server-only", () => ({}));
process.env.DEVDEX_ENC_KEY_V1 ??= Buffer.alloc(32, 7).toString("base64");
