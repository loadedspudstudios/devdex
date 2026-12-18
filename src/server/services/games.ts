import "server-only";
import type { Game, GameStatus } from "@/core/types";
import type { GameCreateInput, GameUpdateInput } from "@/core/schemas";
import { gameCreateSchema, gameUpdateSchema } from "@/core/schemas";
import type { StudioContext } from "../auth";
import { badRequest, dbError, notFound } from "../http";
import { signPaths } from "./storage";
import type { TablesUpdate } from "../db/types";

const SELECT = "*, splash:media_assets!games_splash_asset_id_fkey(storage_path)";

type GameRow = {
  id: string; studio_id: string; title: string; tagline: string | null; description: string | null;
  status: GameStatus; splash_asset_id: string | null; accent_color: string | null; dex_number: number | null;
  sort_order: number; archived_at: string | null; created_at: string; updated_at: string;
  splash: { storage_path: string } | null;
};

function toGame(r: GameRow, urls: Map<string, string>): Game {
  return {
    id: r.id,
    studioId: r.studio_id,
    title: r.title,
    tagline: r.tagline,
    description: r.description,
    status: r.status,
    splashAssetId: r.splash_asset_id,
    splashUrl: r.splash ? (urls.get(r.splash.storage_path) ?? null) : null,
    accentColor: r.accent_color,
    dexNumber: r.dex_number,
    sortOrder: r.sort_order,
    archivedAt: r.archived_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listGames(ctx: StudioContext, opts: { includeArchived?: boolean } = {}): Promise<Game[]> {
  let q = ctx.db.from("games").select(SELECT).eq("studio_id", ctx.studioId).order("sort_order").order("created_at");
  if (!opts.includeArchived) q = q.is("archived_at", null);
  const { data, error } = await q;
  if (error) dbError(error, "Games");
  const rows = data as unknown as GameRow[];
  const urls = await signPaths(ctx.db, rows.map((r) => r.splash?.storage_path));
  const games = rows.map((r) => toGame(r, urls));
  await attachStats(ctx, games);
  return games;
}

async function attachStats(ctx: StudioContext, games: Game[]): Promise<void> {
  if (games.length === 0) return;
  const ids = games.map((g) => g.id);
  const [{ data: logs }, { data: scheduled }] = await Promise.all([
    ctx.db.from("dev_logs").select("game_id, published_at").in("game_id", ids).not("published_at", "is", null),
    ctx.db
      .from("publishing_queue")
      .select("scheduled_for, dev_logs!inner(game_id)")
      .eq("studio_id", ctx.studioId)
      .eq("status", "pending")
      .gt("scheduled_for", new Date().toISOString())
      .order("scheduled_for"),
  ]);
  for (const g of games) {
    const mine = (logs ?? []).filter((l) => l.game_id === g.id);
    const last = mine.map((l) => l.published_at!).sort().at(-1) ?? null;
    const next = (scheduled ?? []).find((s) => s.dev_logs?.game_id === g.id)?.scheduled_for ?? null;
    g.stats = { logsPublished: mine.length, lastPublishedAt: last, nextScheduledAt: next };
  }
}

export async function getGame(ctx: StudioContext, id: string): Promise<Game> {
  const { data, error } = await ctx.db.from("games").select(SELECT).eq("id", id).eq("studio_id", ctx.studioId).maybeSingle();
  if (error) dbError(error, "Game");
  if (!data) throw notFound("Game");
  const row = data as unknown as GameRow;
  const urls = await signPaths(ctx.db, [row.splash?.storage_path]);
  const game = toGame(row, urls);
  await attachStats(ctx, [game]);
  return game;
}

async function assertAsset(ctx: StudioContext, assetId: string | null | undefined) {
  if (!assetId) return;
  const { data } = await ctx.db.from("media_assets").select("id").eq("id", assetId).eq("studio_id", ctx.studioId).maybeSingle();
  if (!data) throw badRequest("Splash image not found in this studio");
}

async function linkSplash(ctx: StudioContext, gameId: string, assetId: string | null | undefined) {
  if (!assetId) return;
  await ctx.db.from("game_media").delete().eq("game_id", gameId).eq("role", "splash");
  await ctx.db.from("game_media").upsert({ game_id: gameId, asset_id: assetId, studio_id: ctx.studioId, role: "splash" });
}

export async function createGame(ctx: StudioContext, raw: GameCreateInput): Promise<Game> {
  const input = gameCreateSchema.parse(raw);
  await assertAsset(ctx, input.splashAssetId);
  const { data, error } = await ctx.db
    .from("games")
    .insert({
      studio_id: ctx.studioId,
      title: input.title,
      tagline: input.tagline ?? null,
      description: input.description ?? null,
      status: input.status,
      accent_color: input.accentColor ?? null,
      splash_asset_id: input.splashAssetId ?? null,
    })
    .select("id")
    .single();
  if (error) dbError(error, "Game");
  await linkSplash(ctx, data.id, input.splashAssetId);
  return getGame(ctx, data.id);
}

export async function updateGame(ctx: StudioContext, id: string, raw: GameUpdateInput): Promise<Game> {
  const input = gameUpdateSchema.parse(raw);
  await assertAsset(ctx, input.splashAssetId);
  const patch: TablesUpdate<"games"> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.tagline !== undefined) patch.tagline = input.tagline ?? null;
  if (input.description !== undefined) patch.description = input.description ?? null;
  if (input.status !== undefined) patch.status = input.status;
  if (input.accentColor !== undefined) patch.accent_color = input.accentColor ?? null;
  if (input.splashAssetId !== undefined) patch.splash_asset_id = input.splashAssetId ?? null;
  if (input.sortOrder !== undefined) patch.sort_order = input.sortOrder;
  if (input.archived !== undefined) patch.archived_at = input.archived ? new Date().toISOString() : null;
  const { data, error } = await ctx.db.from("games").update(patch).eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) dbError(error, "Game");
  if (!data?.length) throw notFound("Game");
  await linkSplash(ctx, id, input.splashAssetId);
  return getGame(ctx, id);
}

/** Persist a new order: ids[0] gets sort_order 1, and so on. */
export async function reorderGames(ctx: StudioContext, ids: string[]): Promise<void> {
  const results = await Promise.all(
    ids.map((id, i) => ctx.db.from("games").update({ sort_order: i + 1 }).eq("id", id).eq("studio_id", ctx.studioId)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) dbError(failed.error, "Game order");
}

export async function deleteGame(ctx: StudioContext, id: string): Promise<void> {
  const { data, error } = await ctx.db.from("games").delete().eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) dbError(error, "Game");
  if (!data?.length) throw notFound("Game");
}
