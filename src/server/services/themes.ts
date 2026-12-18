import "server-only";
import type { Theme, ThemeTokens } from "@/core/types";
import type { ThemeInput } from "@/core/schemas";
import { themeSchema } from "@/core/schemas";
import type { StudioContext } from "../auth";
import { dbError, notFound } from "../http";
import type { Json } from "../db/types";

type Row = { id: string; key: string | null; name: string; studio_id: string | null; tokens: unknown };

const toTheme = (r: Row): Theme => ({
  id: r.id,
  key: r.key,
  name: r.name,
  builtIn: r.studio_id === null,
  tokens: r.tokens as ThemeTokens,
});

export async function listThemes(ctx: StudioContext): Promise<Theme[]> {
  const { data, error } = await ctx.db
    .from("themes")
    .select("id, key, name, studio_id, tokens")
    .or(`studio_id.is.null,studio_id.eq.${ctx.studioId}`)
    .order("created_at");
  if (error) dbError(error, "Themes");
  return (data as Row[]).map(toTheme).sort((a, b) => Number(b.builtIn) - Number(a.builtIn));
}

/** Save a custom theme. The schema refuses screen colours below 4.5:1 contrast. */
export async function saveTheme(ctx: StudioContext, raw: ThemeInput, id?: string): Promise<Theme> {
  const input = themeSchema.parse(raw);
  const q = id
    ? ctx.db.from("themes").update({ name: input.name, tokens: input.tokens as NonNullable<Json> }).eq("id", id).eq("studio_id", ctx.studioId)
    : ctx.db.from("themes").insert({ studio_id: ctx.studioId, name: input.name, tokens: input.tokens as NonNullable<Json> });
  const { data, error } = await q.select("id, key, name, studio_id, tokens").maybeSingle();
  if (error) dbError(error, "Theme");
  if (!data) throw notFound("Theme");
  return toTheme(data as Row);
}

export async function deleteTheme(ctx: StudioContext, id: string): Promise<void> {
  const { data, error } = await ctx.db.from("themes").delete().eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) dbError(error, "Theme");
  if (!data?.length) throw notFound("Theme");
}
