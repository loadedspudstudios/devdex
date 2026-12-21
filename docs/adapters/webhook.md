# Custom webhook adapter

Sends a signed JSON POST to any HTTPS endpoint you own (a site, a bot, Zapier, a Cloudflare Worker).

## Request
```
POST <your url>
Content-Type: application/json
User-Agent: DevDex-Webhook/1.0
Idempotency-Key: <queueId>:<destinationId>
X-DevDex-Timestamp: <unix seconds>
X-DevDex-Signature: sha256=<hex>   (only when a signing secret is set)
```

```json
{
  "event": "devlog.published",
  "idempotencyKey": "…",
  "sentAt": "2026-12-18T22:00:00.000Z",
  "game": { "id": "…", "title": "Hexbound", "tagline": "…", "dexNumber": 1 },
  "devLog": { "id": "…", "title": "Fog of war", "version": "v0.4.2", "url": null },
  "content": { "markdown": "…", "html": "…", "text": "…" },
  "media": [{ "url": "https://…signed, 24 h…", "mimeType": "image/png", "bytes": 12345, "alt": "…" }]
}
```

The connection test sends `{ "event": "devdex.ping", "sentAt": "…" }`.

## Verifying the signature
The signature is `HMAC-SHA256(secret, "<timestamp>.<raw body>")` in hex, prefixed with `sha256=`. Reject requests older than 5 minutes and compare in constant time.

```js
import { createHmac, timingSafeEqual } from "node:crypto";

export function verify(secret, rawBody, headers) {
  const ts = Number(headers["x-devdex-timestamp"]);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) return false;
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(`${ts}.${rawBody}`).digest("hex"));
  const given = Buffer.from(headers["x-devdex-signature"] ?? "");
  return expected.length === given.length && timingSafeEqual(expected, given);
}
```

Use the `Idempotency-Key` header to drop duplicates: a retry after a timeout sends the same key.

## Response
Return any 2xx. Optional JSON `{ "id": "…", "url": "https://…" }` becomes the external id and link shown in the queue.

## Safety rules
- HTTPS only, no credentials in the URL, no redirects followed.
- The host must resolve to a public address (no localhost, private ranges, link-local or metadata IPs). Checked when the connection is saved and again before every send.
- `DEVDEX_ALLOW_LOCAL_WEBHOOKS=1` allows http://localhost for local testing. It is ignored when NODE_ENV is production.

## Error mapping
| Response | DevDex code | Retried |
| --- | --- | --- |
| Unsafe URL | validation | No |
| 401 / 403 | auth_expired | No |
| 429 | rate_limited (honours Retry-After) | Yes |
| Other 4xx | validation | No |
| 5xx, network error, timeout (20 s) | platform_down | Yes, up to 5 attempts |
