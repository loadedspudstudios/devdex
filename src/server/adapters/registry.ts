import type { PlatformKey } from "@/core/types";
import type { PlatformAdapter } from "./types";
import { discord } from "./discord";
import { webhook } from "./webhook";
import { reddit } from "./reddit";

// X, LinkedIn and Facebook join here through the new-adapter skill once their API access is approved.
export const adapters: Partial<Record<PlatformKey, PlatformAdapter>> = { discord, webhook, reddit };

export function getAdapter(key: string): PlatformAdapter {
  const adapter = adapters[key as PlatformKey];
  if (!adapter) throw new Error(`No adapter for platform "${key}"`);
  return adapter;
}
