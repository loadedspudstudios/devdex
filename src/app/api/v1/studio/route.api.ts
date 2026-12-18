import { studioUpdateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { updateStudio, getMe } from "@/server/services/me";

export const PATCH = route(async (req) => {
  const ctx = await requireStudioRole(req, "owner");
  await updateStudio(ctx, await parseJson(req, studioUpdateSchema));
  return ok(await getMe(ctx));
});
