import "server-only";
import type { DevLog, DevLogStatus, PlatformKey, TiptapDoc } from "@/core/types";
import type { DevLogCreateInput, DevLogListQuery, DevLogUpdateInput } from "@/core/schemas";
import { devLogCreateSchema, devLogListQuerySchema, devLogUpdateSchema } from "@/core/schemas";
import { emptyDoc, isTiptapDoc, toPlainText } from "@/core/content";
import type { StudioContext } from "../auth";
import { badRequest, dbError, notFound } from "../http";
import { signPaths } from "./storage";
import type { Json, TablesUpdate } from "../db/types";

const SELECT =
  "*, dev_log_media(position, media_assets(id, storage_path, mime_type, bytes, alt_text))";

type LogRow = {
  id: string; studio_id: string; game_id: string; title: string; body_json: unknown; body_text: string;
  status: DevLogStatus; version_tag: string | null; template_id: string | null; published_at: string | null;
  created_at: string; updated_at: string;
  dev_log_media: { position: number; media_assets: { id: string; storage_path: string; mime_type: string; bytes: number; alt_text: string | null } | null }[];
};

function toDevLog(r: LogRow, urls: Map<string, string>): DevLog {
  return {
    id: r.id,
    studioId: r.studio_id,
    gameId: r.game_id,
    title: r.title,
    bodyJson: isTiptapDoc(r.body_json) ? r.body_json : emptyDoc(),
    bodyText: r.body_text,
    status: r.status,
    versionTag: r.version_tag,
    templateId: r.template_id,
    publishedAt: r.published_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    attachments: (r.dev_log_media ?? [])
      .filter((m) => m.media_assets)
      .sort((a, b) => a.position - b.position)
      .map((m) => ({
        assetId: m.media_assets!.id,
        position: m.position,
        url: urls.get(m.media_assets!.storage_path) ?? null,
        mimeType: m.media_assets!.mime_type,
        bytes: m.media_assets!.bytes,
        altText: m.media_assets!.alt_text,
      })),
  };
}

async function hydrate(ctx: StudioContext, rows: LogRow[]): Promise<DevLog[]> {
  const urls = await signPaths(ctx.db, rows.flatMap((r) => r.dev_log_media.map((m) => m.media_assets?.storage_path)));
  const logs = rows.map((r) => toDevLog(r, urls));
  if (logs.length === 0) return logs;
  const { data: links } = await ctx.db
    .from("publishing_results")
    .select("external_url, publishing_queue!inner(dev_log_id), destinations(label, connections(platform_key))")
    .eq("status", "succeeded")
    .not("external_url", "is", null)
    .in("publishing_queue.dev_log_id", logs.map((l) => l.id));
  for (const l of links ?? []) {
    const log = logs.find((x) => x.id === l.publishing_queue?.dev_log_id);
    if (!log || !l.external_url) continue;
    (log.links ??= []).push({
      platformKey: (l.destinations?.connections?.platform_key ?? "webhook") as PlatformKey,
      label: l.destinations?.label ?? "Post",
      url: l.external_url,
    });
  }
  return logs;
}

export async function listDevLogs(ctx: StudioContext, raw: DevLogListQuery): Promise<DevLog[]> {
  const f = devLogListQuerySchema.parse(raw);
  let q = ctx.db.from("dev_logs").select(SELECT).eq("studio_id", ctx.studioId);
  if (f.gameId) q = q.eq("game_id", f.gameId);
  if (f.status) q = q.eq("status", f.status);
  if (f.q) q = q.textSearch("search", f.q, { type: "websearch", config: "english" });
  if (f.from) q = q.gte("created_at", `${f.from}T00:00:00Z`);
  if (f.to) q = q.lte("created_at", `${f.to}T23:59:59Z`);
  if (f.platform) {
    const { data: hits } = await ctx.db
      .from("publishing_results")
      .select("publishing_queue!inner(dev_log_id), destinations!inner(connections!inner(platform_key))")
      .eq("studio_id", ctx.studioId)
      .eq("status", "succeeded")
      .eq("destinations.connections.platform_key", f.platform);
    const ids = [...new Set((hits ?? []).map((h) => h.publishing_queue?.dev_log_id).filter(Boolean))] as string[];
    if (ids.length === 0) return [];
    q = q.in("id", ids);
  }
  const { data, error } = await q.order("created_at", { ascending: false }).limit(f.limit);
  if (error) dbError(error, "Dev logs");
  return hydrate(ctx, data as unknown as LogRow[]);
}

export async function getDevLog(ctx: StudioContext, id: string): Promise<DevLog> {
  const { data, error } = await ctx.db.from("dev_logs").select(SELECT).eq("id", id).eq("studio_id", ctx.studioId).maybeSingle();
  if (error) dbError(error, "Dev log");
  if (!data) throw notFound("Dev log");
  const [log] = await hydrate(ctx, [data as unknown as LogRow]);
  return log;
}

async function assertGame(ctx: StudioContext, gameId: string) {
  const { data } = await ctx.db.from("games").select("id").eq("id", gameId).eq("studio_id", ctx.studioId).maybeSingle();
  if (!data) throw badRequest("Game not found in this studio");
}

async function setAttachments(ctx: StudioContext, logId: string, assetIds: string[]) {
  if (assetIds.length > 0) {
    const { data } = await ctx.db.from("media_assets").select("id").in("id", assetIds).eq("studio_id", ctx.studioId);
    if ((data?.length ?? 0) !== new Set(assetIds).size) throw badRequest("An attachment was not found in this studio");
  }
  await ctx.db.from("dev_log_media").delete().eq("dev_log_id", logId);
  if (assetIds.length === 0) return;
  const { error } = await ctx.db.from("dev_log_media").insert(
    [...new Set(assetIds)].map((asset_id, position) => ({ dev_log_id: logId, asset_id, studio_id: ctx.studioId, position })),
  );
  if (error) dbError(error, "Attachments");
}

export async function createDevLog(ctx: StudioContext, raw: DevLogCreateInput): Promise<DevLog> {
  const input = devLogCreateSchema.parse(raw);
  await assertGame(ctx, input.gameId);
  const body = (input.bodyJson as TiptapDoc | undefined) ?? emptyDoc();
  const { data, error } = await ctx.db
    .from("dev_logs")
    .insert({
      studio_id: ctx.studioId,
      game_id: input.gameId,
      title: input.title,
      body_json: body as never,
      body_text: toPlainText(body),
      version_tag: input.versionTag ?? null,
      template_id: input.templateId ?? null,
      author_id: ctx.userId,
    })
    .select("id")
    .single();
  if (error) dbError(error, "Dev log");
  if (input.attachmentIds) await setAttachments(ctx, data.id, input.attachmentIds);
  return getDevLog(ctx, data.id);
}

export async function updateDevLog(ctx: StudioContext, id: string, raw: DevLogUpdateInput): Promise<DevLog> {
  const input = devLogUpdateSchema.parse(raw);
  if (input.gameId) await assertGame(ctx, input.gameId);
  const patch: TablesUpdate<"dev_logs"> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.gameId !== undefined) patch.game_id = input.gameId;
  if (input.versionTag !== undefined) patch.version_tag = input.versionTag ?? null;
  if (input.bodyJson !== undefined) {
    patch.body_json = input.bodyJson as unknown as NonNullable<Json>;
    patch.body_text = toPlainText(input.bodyJson as TiptapDoc);
  }
  if (Object.keys(patch).length > 0) {
    const { data, error } = await ctx.db.from("dev_logs").update(patch).eq("id", id).eq("studio_id", ctx.studioId).select("id");
    if (error) dbError(error, "Dev log");
    if (!data?.length) throw notFound("Dev log");
  }
  if (input.attachmentIds) await setAttachments(ctx, id, input.attachmentIds);
  return getDevLog(ctx, id);
}

export async function deleteDevLog(ctx: StudioContext, id: string): Promise<void> {
  const { data, error } = await ctx.db.from("dev_logs").delete().eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) dbError(error, "Dev log");
  if (!data?.length) throw notFound("Dev log");
}

/** Copy a log (title, body, version, attachments) into a fresh draft. */
export async function duplicateDevLog(ctx: StudioContext, id: string): Promise<DevLog> {
  const src = await getDevLog(ctx, id);
  return createDevLog(ctx, {
    gameId: src.gameId,
    title: src.title ? `${src.title} (copy)`.slice(0, 120) : "",
    bodyJson: src.bodyJson as DevLogCreateInput["bodyJson"],
    versionTag: src.versionTag,
    attachmentIds: src.attachments.map((a) => a.assetId),
  });
}
