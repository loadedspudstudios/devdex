import "server-only";
import type { Template } from "@/core/types";
import type { TemplateInput } from "@/core/schemas";
import { templateSchema, templateUpdateSchema } from "@/core/schemas";
import { emptyDoc, isTiptapDoc } from "@/core/content";
import type { StudioContext } from "../auth";
import { dbError, notFound } from "../http";
import type { Json, TablesUpdate } from "../db/types";

type Row = { id: string; name: string; title_pattern: string; body_json: unknown; default_profile_id: string | null; updated_at: string };

const toTemplate = (r: Row): Template => ({
  id: r.id,
  name: r.name,
  titlePattern: r.title_pattern,
  bodyJson: isTiptapDoc(r.body_json) ? r.body_json : emptyDoc(),
  defaultProfileId: r.default_profile_id,
  updatedAt: r.updated_at,
});

export async function listTemplates(ctx: StudioContext): Promise<Template[]> {
  const { data, error } = await ctx.db.from("templates").select("*").eq("studio_id", ctx.studioId).order("name");
  if (error) dbError(error, "Templates");
  return data.map(toTemplate);
}

export async function createTemplate(ctx: StudioContext, raw: TemplateInput): Promise<Template> {
  const input = templateSchema.parse(raw);
  const { data, error } = await ctx.db
    .from("templates")
    .insert({
      studio_id: ctx.studioId,
      name: input.name,
      title_pattern: input.titlePattern,
      body_json: input.bodyJson as never,
      default_profile_id: input.defaultProfileId ?? null,
    })
    .select("*")
    .single();
  if (error) dbError(error, "Template");
  return toTemplate(data);
}

export async function updateTemplate(ctx: StudioContext, id: string, raw: Partial<TemplateInput>): Promise<Template> {
  const input = templateUpdateSchema.parse(raw);
  const patch: TablesUpdate<"templates"> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.titlePattern !== undefined) patch.title_pattern = input.titlePattern;
  if (input.bodyJson !== undefined) patch.body_json = input.bodyJson as unknown as NonNullable<Json>;
  if (input.defaultProfileId !== undefined) patch.default_profile_id = input.defaultProfileId ?? null;
  const { data, error } = await ctx.db.from("templates").update(patch).eq("id", id).eq("studio_id", ctx.studioId).select("*").maybeSingle();
  if (error) dbError(error, "Template");
  if (!data) throw notFound("Template");
  return toTemplate(data);
}

export async function deleteTemplate(ctx: StudioContext, id: string): Promise<void> {
  const { data, error } = await ctx.db.from("templates").delete().eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) dbError(error, "Template");
  if (!data?.length) throw notFound("Template");
}
