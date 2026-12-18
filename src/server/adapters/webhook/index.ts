import { toHtml, toMarkdown, toPlainText } from "@/core/content";
import type { PlatformAdapter, ValidationIssue } from "../types";
import { classifyHttp, networkFailure, readErrorMessage, REQUEST_TIMEOUT_MS } from "../errors";
import { signPayload } from "./signature";
import { assertSafeOutboundUrl, UnsafeUrlError } from "../../net/safe-url";

const MAX_MEDIA = 20;

export interface WebhookPayload {
  event: "devlog.published";
  idempotencyKey: string;
  sentAt: string;
  game: { id: string; title: string; tagline: string | null; dexNumber: number | null };
  devLog: { id: string; title: string; version: string | null; url: string | null };
  content: { markdown: string; html: string; text: string };
  media: { url: string | null; mimeType: string; bytes: number; alt: string | null }[];
}

function creds(c: Record<string, unknown>): { url: string; signingSecret?: string } {
  if (typeof c.url !== "string") throw new Error("Webhook connection is missing its URL");
  return { url: c.url, signingSecret: typeof c.signingSecret === "string" ? c.signingSecret : undefined };
}

export const webhook: PlatformAdapter = {
  key: "webhook",
  capabilities: { maxImages: MAX_MEDIA, maxImageBytes: 20 * 1024 * 1024, supportsTitle: true, supportsMarkdown: true },

  render(log, game) {
    const meta = {
      game: { id: game.id, title: game.title, tagline: game.tagline, dexNumber: game.dexNumber },
      devLog: { id: log.id, title: log.title, version: log.versionTag, url: log.publicUrl ?? null },
      html: toHtml(log.bodyJson),
      text: toPlainText(log.bodyJson),
    };
    return { title: log.title, body: toMarkdown(log.bodyJson), media: log.media.slice(0, MAX_MEDIA), link: log.publicUrl ?? undefined, meta };
  },

  validate(post): ValidationIssue[] {
    return post.title?.trim() ? [] : [{ level: "error", message: "Add a title before sending to a webhook" }];
  },

  async publish(post, ctx) {
    const { url, signingSecret } = creds(ctx.credentials);
    const meta = post.meta as { game: WebhookPayload["game"]; devLog: WebhookPayload["devLog"]; html: string; text: string };
    const payload: WebhookPayload = {
      event: "devlog.published",
      idempotencyKey: ctx.idempotencyKey,
      sentAt: new Date().toISOString(),
      game: meta.game,
      devLog: meta.devLog,
      content: { markdown: post.body, html: meta.html, text: meta.text },
      media: post.media.map((m) => ({ url: m.url ?? null, mimeType: m.mimeType, bytes: m.bytes, alt: m.altText })),
    };
    const body = JSON.stringify(payload);
    const ts = Math.floor(Date.now() / 1000);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "User-Agent": "DevDex-Webhook/1.0",
      "Idempotency-Key": ctx.idempotencyKey,
      "X-DevDex-Timestamp": String(ts),
    };
    if (signingSecret) headers["X-DevDex-Signature"] = signPayload(signingSecret, ts, body);
    try {
      await assertSafeOutboundUrl(url); // re-check at send time (DNS can change after connect)
    } catch (err) {
      if (err instanceof UnsafeUrlError) return { ok: false, code: "validation", message: err.message, retryable: false };
      return networkFailure(err);
    }
    let res: Response;
    try {
      res = await fetch(url, { method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (err) {
      return networkFailure(err);
    }
    if (!res.ok) return classifyHttp(res.status, res.headers, await readErrorMessage(res));
    let externalId = ctx.idempotencyKey;
    let externalUrl: string | undefined;
    try {
      const json = (await res.json()) as { id?: unknown; url?: unknown };
      if (typeof json.id === "string" || typeof json.id === "number") externalId = String(json.id);
      if (typeof json.url === "string" && /^https:\/\//.test(json.url)) externalUrl = json.url;
    } catch {
      /* receivers may return an empty body */
    }
    return { ok: true, externalId, externalUrl };
  },

  async testConnection(ctx) {
    const { url, signingSecret } = creds(ctx.credentials);
    const body = JSON.stringify({ event: "devdex.ping", sentAt: new Date().toISOString() });
    const ts = Math.floor(Date.now() / 1000);
    const headers: Record<string, string> = { "Content-Type": "application/json", "X-DevDex-Timestamp": String(ts) };
    if (signingSecret) headers["X-DevDex-Signature"] = signPayload(signingSecret, ts, body);
    try {
      await assertSafeOutboundUrl(url);
      const res = await fetch(url, { method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      return res.ok ? { ok: true, account: new URL(url).host } : { ok: false, message: await readErrorMessage(res) };
    } catch (err) {
      return { ok: false, message: networkFailure(err).message };
    }
  },
};
