import { toMarkdown, truncate } from "@/core/content";
import { redditTargetSchema } from "@/core/schemas";
import type { DecryptedCredentials, PlatformAdapter, ValidationIssue } from "../types";
import { classifyHttp, networkFailure, readErrorMessage, REQUEST_TIMEOUT_MS } from "../errors";

const TITLE_LIMIT = 300;
const BODY_LIMIT = 40_000;
const SCOPES = ["identity", "submit", "flair"];
const AUTH_BASE = "https://www.reddit.com/api/v1";
const API_BASE = "https://oauth.reddit.com";

function userAgent(): string {
  return process.env.REDDIT_USER_AGENT ?? "web:devdex:v0.1.0";
}

function clientAuth(): string {
  const id = process.env.REDDIT_CLIENT_ID;
  const secret = process.env.REDDIT_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Reddit is not configured (REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET)");
  return "Basic " + Buffer.from(`${id}:${secret}`).toString("base64");
}

async function tokenRequest(params: Record<string, string>): Promise<DecryptedCredentials> {
  const res = await fetch(`${AUTH_BASE}/access_token`, {
    method: "POST",
    headers: { Authorization: clientAuth(), "Content-Type": "application/x-www-form-urlencoded", "User-Agent": userAgent() },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const json = (await res.json().catch(() => ({}))) as {
    access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error?: string;
  };
  if (!res.ok || !json.access_token) throw new Error(`Reddit token request failed: ${json.error ?? res.status}`);
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? params.refresh_token,
    expiresAt: new Date(Date.now() + (json.expires_in ?? 3600) * 1000).toISOString(),
    scope: json.scope,
  };
}

export const reddit: PlatformAdapter = {
  key: "reddit",
  capabilities: { charLimit: BODY_LIMIT, maxImages: 0, maxImageBytes: 20 * 1024 * 1024, supportsTitle: true, supportsMarkdown: true },

  render(log, game) {
    const title = [game.title, log.title, log.versionTag ? `(${log.versionTag})` : ""].filter(Boolean).join(": ").replace(/: \(/, " (");
    return {
      title: truncate(title, TITLE_LIMIT),
      body: truncate(toMarkdown(log.bodyJson), BODY_LIMIT, log.publicUrl),
      media: [], // V1 posts text; image posts need Reddit's media upload lease (later)
      link: log.publicUrl ?? undefined,
      meta: { droppedImages: log.media.length },
    };
  },

  validate(post, target): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    if (!post.title?.trim()) issues.push({ level: "error", message: "Reddit posts need a title" });
    if (!redditTargetSchema.safeParse(target).success) issues.push({ level: "error", message: "This destination needs a subreddit" });
    const dropped = Number((post.meta as { droppedImages?: number } | undefined)?.droppedImages ?? 0);
    if (dropped > 0) issues.push({ level: "warning", message: `Reddit posts are text-only for now; ${dropped} image(s) will not be included` });
    return issues;
  },

  async publish(post, ctx) {
    const target = redditTargetSchema.safeParse(ctx.destination.target);
    if (!target.success) return { ok: false, code: "validation", message: "Destination has no subreddit", retryable: false };
    const form = new URLSearchParams({
      api_type: "json",
      sr: target.data.subreddit,
      kind: "self",
      title: post.title ?? "",
      text: post.body,
      resubmit: "true",
      sendreplies: "true",
    });
    if (target.data.flairId) form.set("flair_id", target.data.flairId);
    if (target.data.flairText) form.set("flair_text", target.data.flairText);
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/submit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${String(ctx.credentials.accessToken)}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": userAgent(),
        },
        body: form,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      return networkFailure(err);
    }
    if (!res.ok) return classifyHttp(res.status, res.headers, await readErrorMessage(res));
    const json = (await res.json()) as { json?: { errors?: string[][]; data?: { url?: string; name?: string; id?: string } } };
    const errors = json.json?.errors ?? [];
    if (errors.length > 0) {
      const message = errors.map((e) => e.slice(0, 2).join(": ")).join("; ");
      const limited = errors.some((e) => e[0] === "RATELIMIT");
      return limited
        ? { ok: false, code: "rate_limited", message, retryable: true, retryAfterSeconds: 600 }
        : { ok: false, code: "validation", message, retryable: false };
    }
    const data = json.json?.data;
    return { ok: true, externalId: data?.name ?? data?.id ?? "", externalUrl: data?.url };
  },

  async testConnection(ctx) {
    try {
      const res = await fetch(`${API_BASE}/api/v1/me`, {
        headers: { Authorization: `Bearer ${String(ctx.credentials.accessToken)}`, "User-Agent": userAgent() },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) return { ok: false, message: await readErrorMessage(res) };
      const me = (await res.json()) as { name?: string };
      return { ok: true, account: me.name ? `u/${me.name}` : "Reddit account" };
    } catch (err) {
      return { ok: false, message: networkFailure(err).message };
    }
  },

  refreshCredentials(creds) {
    if (typeof creds.refreshToken !== "string") throw new Error("No refresh token; reconnect Reddit");
    return tokenRequest({ grant_type: "refresh_token", refresh_token: creds.refreshToken });
  },

  oauth: {
    authorizeUrl(state, redirectUri) {
      const params = new URLSearchParams({
        client_id: process.env.REDDIT_CLIENT_ID ?? "",
        response_type: "code",
        state,
        redirect_uri: redirectUri,
        duration: "permanent",
        scope: SCOPES.join(" "),
      });
      return `${AUTH_BASE}/authorize?${params}`;
    },
    exchangeCode(code, redirectUri) {
      return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri });
    },
  },
};
