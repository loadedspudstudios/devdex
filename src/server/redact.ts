// Strips secrets from strings before they reach logs, error messages or Sentry.
const PATTERNS: [RegExp, string][] = [
  [/https:\/\/(?:canary\.|ptb\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+/gi, "https://discord.com/api/webhooks/[redacted]"],
  [/(authorization:\s*)(bearer|basic)\s+[\w.~+/=-]+/gi, "$1$2 [redacted]"],
  [/\b(bearer)\s+[\w.~+/=-]{12,}/gi, "$1 [redacted]"],
  [/("?(?:access_token|refresh_token|client_secret|token|secret|webhookUrl|webhook_url|signingSecret|password)"?\s*[:=]\s*)"?[^"\s,}&]+"?/gi, '$1"[redacted]"'],
  [/([?&](?:access_token|token|code|client_secret)=)[^&\s]+/gi, "$1[redacted]"],
];

export function redact(input: string): string {
  return PATTERNS.reduce((s, [re, rep]) => s.replace(re, rep), input);
}

/** Deep-redact an object (for rendered_payload audit rows and logs). */
export function redactObject<T>(value: T): T {
  if (typeof value === "string") return redact(value) as T;
  if (Array.isArray(value)) return value.map(redactObject) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = /secret|token|password|authorization|webhook_?url/i.test(k) ? "[redacted]" : redactObject(v);
    }
    return out as T;
  }
  return value;
}
