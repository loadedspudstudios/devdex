import type { PublishOutcome } from "./types";
import { redact } from "../redact";

type Failure = Extract<PublishOutcome, { ok: false }>;

function retryAfter(headers: Headers): number | undefined {
  const raw = headers.get("retry-after") ?? headers.get("x-ratelimit-reset-after") ?? headers.get("x-ratelimit-reset");
  if (!raw) return undefined;
  const n = Number(raw);
  if (Number.isFinite(n)) return Math.max(1, Math.ceil(n));
  const date = Date.parse(raw);
  return Number.isFinite(date) ? Math.max(1, Math.ceil((date - Date.now()) / 1000)) : undefined;
}

/**
 * Map an HTTP failure to a PublishOutcome: 401/403 auth_expired, 429 rate_limited (with
 * Retry-After), other 4xx validation (not retryable), 5xx platform_down (retryable).
 */
export function classifyHttp(status: number, headers: Headers, platformMessage: string): Failure {
  const message = redact(platformMessage || `HTTP ${status}`).slice(0, 500);
  if (status === 401 || status === 403) return { ok: false, code: "auth_expired", message, retryable: false };
  if (status === 429) return { ok: false, code: "rate_limited", message, retryable: true, retryAfterSeconds: retryAfter(headers) ?? 30 };
  if (status >= 400 && status < 500) return { ok: false, code: "validation", message, retryable: false };
  if (status >= 500) return { ok: false, code: "platform_down", message, retryable: true, retryAfterSeconds: retryAfter(headers) };
  return { ok: false, code: "unknown", message, retryable: false };
}

/** Network errors (DNS, reset, timeout) are treated as a platform outage and retried. */
export function networkFailure(err: unknown): Failure {
  const message = redact(err instanceof Error ? err.message : String(err)).slice(0, 500);
  return { ok: false, code: "platform_down", message: `Network error: ${message}`, retryable: true };
}

export async function readErrorMessage(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  try {
    const json = JSON.parse(text) as { message?: string; error?: string | { message?: string }; json?: { errors?: unknown[][] } };
    if (typeof json.message === "string") return json.message;
    if (typeof json.error === "string") return json.error;
    if (json.error && typeof json.error === "object" && json.error.message) return json.error.message;
    if (json.json?.errors?.length) return json.json.errors.map((e) => e.join(": ")).join("; ");
  } catch {
    /* not JSON */
  }
  return text.slice(0, 300);
}

export const REQUEST_TIMEOUT_MS = 20_000;
