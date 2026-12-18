import "server-only";
import { emptyDoc, isTiptapDoc } from "@/core/content";
import type { Db } from "../db/user";
import type { DevLogForPublish, GameSummary, MediaRef } from "../adapters/types";

const SIGNED_MEDIA_SECONDS = 24 * 60 * 60;

/** Load a dev log, its game and ordered media in the shape adapters render from. */
export async function loadLogForPublish(
  db: Db,
  devLogId: string,
  opts: { signMedia?: boolean } = {},
): Promise<{ log: DevLogForPublish; game: GameSummary } | null> {
  const { data } = await db
    .from("dev_logs")
    .select(
      "id, title, body_json, version_tag, games(id, title, tagline, accent_color, dex_number), dev_log_media(position, media_assets(id, storage_path, mime_type, bytes, alt_text))",
    )
    .eq("id", devLogId)
    .maybeSingle();
  if (!data || !data.games) return null;
  const media: MediaRef[] = (data.dev_log_media ?? [])
    .filter((m) => m.media_assets)
    .sort((a, b) => a.position - b.position)
    .map((m) => ({
      assetId: m.media_assets!.id,
      storagePath: m.media_assets!.storage_path,
      mimeType: m.media_assets!.mime_type,
      bytes: m.media_assets!.bytes,
      altText: m.media_assets!.alt_text,
    }));
  if (opts.signMedia && media.length > 0) {
    const { data: signed } = await db.storage.from("media").createSignedUrls(media.map((m) => m.storagePath), SIGNED_MEDIA_SECONDS);
    for (const m of media) m.url = signed?.find((s) => s.path === m.storagePath)?.signedUrl ?? undefined;
  }
  return {
    log: {
      id: data.id,
      title: data.title,
      bodyJson: isTiptapDoc(data.body_json) ? data.body_json : emptyDoc(),
      versionTag: data.version_tag,
      media,
      publicUrl: null,
    },
    game: {
      id: data.games.id,
      title: data.games.title,
      tagline: data.games.tagline,
      accentColor: data.games.accent_color,
      dexNumber: data.games.dex_number,
    },
  };
}
