import "server-only";
import { z } from "zod";
import type { PlatformKey, TiptapDoc } from "@/core/types";
import { previewRequestSchema } from "@/core/schemas";
import { emptyDoc, isTiptapDoc } from "@/core/content";
import type { StudioContext } from "../auth";
import { badRequest, dbError } from "../http";
import { getAdapter } from "../adapters/registry";
import type { MediaRef, ValidationIssue } from "../adapters/types";

export interface PreviewItem {
  destinationId: string;
  label: string;
  platformKey: PlatformKey;
  title?: string;
  body: string;
  mediaCount: number;
  charLimit: number | null;
  supportsMarkdown: boolean;
  issues: ValidationIssue[];
}

/** Render the unsaved draft exactly as each selected destination will receive it. */
export async function previewPost(ctx: StudioContext, raw: z.input<typeof previewRequestSchema>): Promise<PreviewItem[]> {
  const input = previewRequestSchema.parse(raw);
  const { data: game } = await ctx.db
    .from("games")
    .select("id, title, tagline, accent_color, dex_number")
    .eq("id", input.gameId)
    .eq("studio_id", ctx.studioId)
    .maybeSingle();
  if (!game) throw badRequest("Game not found in this studio");
  if (input.destinationIds.length === 0) return [];
  const { data: dests, error } = await ctx.db
    .from("destinations")
    .select("id, label, target, connections(platform_key, platforms(enabled))")
    .in("id", input.destinationIds)
    .eq("studio_id", ctx.studioId);
  if (error) dbError(error, "Destinations");
  const body: TiptapDoc = isTiptapDoc(input.bodyJson) ? input.bodyJson : emptyDoc();
  const media: MediaRef[] = Array.from({ length: input.attachmentCount }, (_, i) => ({
    assetId: `preview-${i}`,
    storagePath: "",
    mimeType: "image/png",
    bytes: 0,
    altText: null,
  }));
  const log = { id: input.devLogId ?? "draft", title: input.title, bodyJson: body, versionTag: input.versionTag ?? null, media };
  const summary = { id: game.id, title: game.title, tagline: game.tagline, accentColor: game.accent_color, dexNumber: game.dex_number };
  return (dests ?? []).map((d) => {
    const key = (d.connections?.platform_key ?? "webhook") as PlatformKey;
    const adapter = getAdapter(key);
    const post = adapter.render(log, summary, d.target);
    const issues = adapter.validate(post, d.target);
    if (!input.title.trim()) issues.unshift({ level: "error", message: "Add a title before queueing" });
    if (!d.connections?.platforms?.enabled) issues.unshift({ level: "error", message: "This platform is not enabled yet" });
    return {
      destinationId: d.id,
      label: d.label,
      platformKey: key,
      title: post.title,
      body: post.body,
      mediaCount: post.media.length,
      charLimit: adapter.capabilities.charLimit ?? null,
      supportsMarkdown: adapter.capabilities.supportsMarkdown,
      issues,
    };
  });
}
