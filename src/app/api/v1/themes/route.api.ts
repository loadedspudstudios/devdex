import { themeSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { listThemes, saveTheme } from "@/server/services/themes";

export const GET = route(async (req) => ok(await listThemes(await requireStudioRole(req))));

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await saveTheme(ctx, await parseJson(req, themeSchema)), 201);
});
