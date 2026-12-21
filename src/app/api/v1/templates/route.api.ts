import { templateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { createTemplate, listTemplates } from "@/server/services/templates";

export const GET = route(async (req) => ok(await listTemplates(await requireStudioRole(req))));

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await createTemplate(ctx, await parseJson(req, templateSchema)), 201);
});
