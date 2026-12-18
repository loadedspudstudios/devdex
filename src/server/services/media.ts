import "server-only";
import { randomUUID } from "node:crypto";
import type { AllowedImageType, MediaAsset } from "@/core/types";
import { MAX_UPLOAD_BYTES } from "@/core/types";
import type { UploadRequest } from "@/core/schemas";
import type { StudioContext } from "../auth";
import { ApiError, badRequest, dbError, notFound } from "../http";
import { MEDIA_BUCKET, signPaths } from "./storage";
import { sniffImageType } from "./sniff";

const EXT: Record<AllowedImageType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

type MediaRow = {
  id: string; studio_id: string; storage_path: string; mime_type: string; bytes: number;
  width: number | null; height: number | null; alt_text: string | null; created_at: string;
};

export function toMediaAsset(row: MediaRow, url: string | null): MediaAsset {
  return {
    id: row.id,
    studioId: row.studio_id,
    storagePath: row.storage_path,
    mimeType: row.mime_type as AllowedImageType,
    bytes: row.bytes,
    width: row.width,
    height: row.height,
    altText: row.alt_text,
    createdAt: row.created_at,
    url,
  };
}

export async function listMedia(ctx: StudioContext): Promise<(MediaAsset & { usage: string[] })[]> {
  const { data, error } = await ctx.db
    .from("media_assets")
    .select("*, game_media(role, games(title)), dev_log_media(dev_logs(title)), splash_games:games!games_splash_asset_id_fkey(title)")
    .eq("studio_id", ctx.studioId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) dbError(error, "Media");
  const urls = await signPaths(ctx.db, data.map((r) => r.storage_path));
  return data.map((r) => {
    const usage = new Set<string>();
    for (const g of r.splash_games ?? []) usage.add(`Splash: ${g.title}`);
    for (const gm of r.game_media ?? []) if (gm.games) usage.add(`${gm.role}: ${gm.games.title}`);
    for (const dm of r.dev_log_media ?? []) if (dm.dev_logs) usage.add(`Log: ${dm.dev_logs.title || "Untitled"}`);
    return { ...toMediaAsset(r, urls.get(r.storage_path) ?? null), usage: [...usage] };
  });
}

/** Create the media_assets row and a signed upload URL into media/{studio_id}/. */
export async function createUpload(ctx: StudioContext, input: UploadRequest) {
  const mime = input.mimeType as AllowedImageType;
  const path = `${ctx.studioId}/${randomUUID()}.${EXT[mime]}`;
  const { data: row, error } = await ctx.db
    .from("media_assets")
    .insert({
      studio_id: ctx.studioId,
      storage_path: path,
      mime_type: mime,
      bytes: input.bytes,
      width: input.width ?? null,
      height: input.height ?? null,
      alt_text: input.altText ?? null,
      uploaded_by: ctx.userId,
    })
    .select("*")
    .single();
  if (error) dbError(error, "Media");
  const { data: signed, error: sErr } = await ctx.db.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
  if (sErr || !signed) {
    await ctx.db.from("media_assets").delete().eq("id", row.id);
    throw new ApiError(500, "storage_error", "Could not create an upload URL");
  }
  return { asset: toMediaAsset(row, null), upload: { path, token: signed.token, signedUrl: signed.signedUrl } };
}

/**
 * Called after the browser finishes uploading. Sniffs the real file type from its bytes and
 * enforces the size cap; anything that is not a real image is deleted.
 */
export async function completeUpload(ctx: StudioContext, assetId: string): Promise<MediaAsset> {
  const { data: row, error } = await ctx.db
    .from("media_assets").select("*").eq("id", assetId).eq("studio_id", ctx.studioId).maybeSingle();
  if (error) dbError(error, "Media");
  if (!row) throw notFound("Media asset");
  const { data: blob, error: dErr } = await ctx.db.storage.from(MEDIA_BUCKET).download(row.storage_path);
  if (dErr || !blob) {
    await ctx.db.from("media_assets").delete().eq("id", assetId);
    throw badRequest("The upload did not finish. Try again");
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const sniffed = sniffImageType(bytes);
  const reject = async (msg: string): Promise<never> => {
    await ctx.db.storage.from(MEDIA_BUCKET).remove([row.storage_path]);
    await ctx.db.from("media_assets").delete().eq("id", assetId);
    throw badRequest(msg);
  };
  if (!sniffed) await reject("That file is not a PNG, JPEG, GIF or WebP image");
  if (bytes.byteLength > MAX_UPLOAD_BYTES) await reject("Images must be 20 MB or smaller");
  const patch = { mime_type: sniffed!.mime, bytes: bytes.byteLength, width: sniffed!.width ?? row.width, height: sniffed!.height ?? row.height };
  const { data: updated, error: uErr } = await ctx.db.from("media_assets").update(patch).eq("id", assetId).select("*").single();
  if (uErr) dbError(uErr, "Media");
  const urls = await signPaths(ctx.db, [updated.storage_path]);
  return toMediaAsset(updated, urls.get(updated.storage_path) ?? null);
}

export async function updateMedia(ctx: StudioContext, id: string, altText: string | null): Promise<void> {
  const { error, count } = await ctx.db
    .from("media_assets").update({ alt_text: altText }, { count: "exact" }).eq("id", id).eq("studio_id", ctx.studioId);
  if (error) dbError(error, "Media");
  if (!count) throw notFound("Media asset");
}

/** Delete an asset only when nothing uses it. */
export async function deleteMedia(ctx: StudioContext, id: string): Promise<void> {
  const [splash, gm, dm] = await Promise.all([
    ctx.db.from("games").select("id", { count: "exact", head: true }).eq("splash_asset_id", id),
    ctx.db.from("game_media").select("asset_id", { count: "exact", head: true }).eq("asset_id", id),
    ctx.db.from("dev_log_media").select("asset_id", { count: "exact", head: true }).eq("asset_id", id),
  ]);
  if ((splash.count ?? 0) + (gm.count ?? 0) + (dm.count ?? 0) > 0) {
    throw new ApiError(409, "in_use", "This image is still used by a game or dev log");
  }
  const { data: row } = await ctx.db.from("media_assets").select("storage_path").eq("id", id).eq("studio_id", ctx.studioId).maybeSingle();
  if (!row) throw notFound("Media asset");
  await ctx.db.storage.from(MEDIA_BUCKET).remove([row.storage_path]);
  const { error } = await ctx.db.from("media_assets").delete().eq("id", id);
  if (error) dbError(error, "Media");
}
