# Reddit adapter

Text (self) posts to a subreddit through Reddit's OAuth API. **Disabled until Reddit approves API access** (the `platforms.enabled` flag for `reddit` is false in the seed).

## Before enabling
1. Apply for Data API access under Reddit's Responsible Builder Policy and wait for approval.
2. Create a "web app" at https://www.reddit.com/prefs/apps with redirect URI `https://<your domain>/api/oauth/reddit/callback` (and `http://localhost:3000/api/oauth/reddit/callback` for local).
3. Set `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` and `REDDIT_USER_AGENT` (format `web:devdex:v0.1.0 (by /u/<your username>)`).
4. New migration: `update platforms set enabled = true where key = 'reddit';`
5. Live smoke test against a private test subreddit before using it for real.

## Flow
- Connect: `/api/oauth/reddit/start` → Reddit consent (scopes `identity submit flair`, `duration=permanent`) → `/api/oauth/reddit/callback`. The state is HMAC-signed, bound to user, studio and platform, and expires after 10 minutes.
- Tokens are encrypted in `connection_secrets`. The `refresh-connections` cron (every 30 minutes) refreshes tokens that expire within the hour. A refresh failure marks the connection expired and the UI shows Reconnect.
- Each destination is one subreddit, with optional flair id or text.

## What gets posted
- Title: `Game: Log title (version)`, up to 300 characters.
- Body: the log as Reddit markdown, up to 40,000 characters.
- Images are not posted yet (they need Reddit's media upload lease). The preview warns when a log has images.

## Error mapping
| Response | DevDex code | Retried |
| --- | --- | --- |
| 401 / 403 | auth_expired (connection marked expired) | No |
| 429 or `RATELIMIT` in the body | rate_limited (10 min for in-body limits) | Yes |
| Other errors in `json.errors` (e.g. `SUBREDDIT_NOEXIST`) | validation | No |
| 5xx, network error | platform_down | Yes, up to 5 attempts |
