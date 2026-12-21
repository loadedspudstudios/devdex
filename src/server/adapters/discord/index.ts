import { toMarkdown, truncate } from "@/core/content";
import type { PlatformAdapter, RenderedPost, ValidationIssue } from "../types";
import { classifyHttp, networkFailure, readErrorMessage, REQUEST_TIMEOUT_MS } from "../errors";

const CHAR_LIMIT = 2000;
const MAX_FILES = 10;
// Discord's default upload limit for servers without boosts. Check the server's limit.
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function webhookUrl(creds: Record<string, unknown>): string {
  const url = creds.webhookUrl;
  if (typeof url !== "string") throw new Error("Discord connection is missing its webhook URL");
  return url;
}

export const discord: PlatformAdapter = {
  key: "discord",
  capabilities: { charLimit: CHAR_LIMIT, maxImages: MAX_FILES, maxImageBytes: MAX_FILE_BYTES, supportsTitle: true, supportsMarkdown: true },

  render(log, game) {
    const heading = [log.title, log.versionTag ? `(${log.versionTag})` : ""].filter(Boolean).join(" ");
    const header = `## ${heading}\n-# ${game.title}`;
    const body = toMarkdown(log.bodyJson);
    const full = body ? `${header}\n\n${body}` : header;
    return {
      title: log.title,
      body: truncate(full, CHAR_LIMIT, log.publicUrl),
      media: log.media.slice(0, MAX_FILES),
      link: log.publicUrl ?? undefined,
      meta: { accentColor: game.accentColor },
    };
  },

  validate(post: RenderedPost): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    if (!post.body.trim()) issues.push({ level: "error", message: "Discord posts need some text" });
    if (post.body.length > CHAR_LIMIT) issues.push({ level: "error", message: `Discord allows ${CHAR_LIMIT} characters` });
    for (const m of post.media) {
      if (m.bytes > MAX_FILE_BYTES) {
        issues.push({ level: "warning", message: `An image is over 10 MB and may be rejected unless the server is boosted` });
        break;
      }
    }
    return issues;
  },

  async publish(post, ctx) {
    const form = new FormData();
    form.append(
      "payload_json",
      JSON.stringify({
        content: post.body,
        allowed_mentions: { parse: [] }, // never ping @everyone from a dev log
        attachments: post.media.map((m, i) => ({ id: i, description: m.altText?.slice(0, 1000) ?? undefined })),
      }),
    );
    for (const [i, m] of post.media.entries()) {
      const blob = await ctx.fetchMedia(m);
      const ext = m.mimeType.split("/")[1] ?? "png";
      form.append(`files[${i}]`, blob, `image-${i + 1}.${ext === "jpeg" ? "jpg" : ext}`);
    }
    let res: Response;
    try {
      res = await fetch(`${webhookUrl(ctx.credentials)}?wait=true`, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      return networkFailure(err);
    }
    if (!res.ok) return classifyHttp(res.status, res.headers, await readErrorMessage(res));
    const msg = (await res.json()) as { id: string; channel_id: string };
    const guildId = ctx.destination.target.guildId;
    return {
      ok: true,
      externalId: msg.id,
      externalUrl: typeof guildId === "string" ? `https://discord.com/channels/${guildId}/${msg.channel_id}/${msg.id}` : undefined,
    };
  },

  async testConnection(ctx) {
    try {
      const res = await fetch(webhookUrl(ctx.credentials), { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (!res.ok) return { ok: false, message: await readErrorMessage(res) };
      const hook = (await res.json()) as { name?: string; guild_id?: string; channel_id?: string };
      return {
        ok: true,
        account: hook.name ?? "Discord webhook",
        details: { guildId: hook.guild_id, channelId: hook.channel_id },
      };
    } catch (err) {
      return { ok: false, message: networkFailure(err).message };
    }
  },
};
