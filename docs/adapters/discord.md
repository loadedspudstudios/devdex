# Discord adapter

Posts through a channel webhook. No bot, no OAuth.

## Setup
1. In Discord: Server Settings → Integrations → Webhooks → New Webhook. Pick the channel, copy the URL.
2. In DevDex: Connections → Discord → paste the URL. DevDex calls the webhook once (GET) to check it and shows its name.
3. The URL is encrypted (AES-256-GCM) in `connection_secrets` and shown only as a masked hint afterwards.

## What gets posted
- `## Title (version)` then `-# Game title` (small text), then the log body as Discord markdown.
- Up to 10 images as attachments, with alt text as the attachment description.
- `allowed_mentions: { parse: [] }`, so a log can never ping @everyone or a role.
- Bodies over 2,000 characters are cut on a word boundary with `…` and the log's public link.
- Message links use the server id saved when the connection was tested.

## Limits
| Limit | Value |
| --- | --- |
| Characters | 2,000 |
| Files | 10 per message |
| File size | 10 MB without boosts (warning shown, not blocked) |

## Error mapping
| Discord response | DevDex code | Retried |
| --- | --- | --- |
| 401 / 403 | auth_expired (Reconnect shown) | No |
| 404 (webhook deleted) and other 4xx | validation | No |
| 429 | rate_limited (honours Retry-After) | Yes |
| 5xx, network error, timeout (20 s) | platform_down | Yes, up to 5 attempts |
