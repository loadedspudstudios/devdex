import { templateUpdateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { deleteTemplate, updateTemplate } from "@/server/services/templates";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await updateTemplate(ctx, (await params).id, await parseJson(req, templateUpdateSchema)));
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteTemplate(ctx, (await params).id);
  return ok({ deleted: true });
});
