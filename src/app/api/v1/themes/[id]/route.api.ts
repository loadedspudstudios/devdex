import { themeSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { deleteTheme, saveTheme } from "@/server/services/themes";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await saveTheme(ctx, await parseJson(req, themeSchema), (await params).id));
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteTheme(ctx, (await params).id);
  return ok({ deleted: true });
});
