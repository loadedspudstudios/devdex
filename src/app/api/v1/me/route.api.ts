import { profileUpdateSchema } from "@/core/schemas";
import { requireUser } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { getMe, updateMe } from "@/server/services/me";

export const GET = route(async (req) => ok(await getMe(await requireUser(req))));

export const PATCH = route(async (req) => {
  const ctx = await requireUser(req);
  return ok(await updateMe(ctx, await parseJson(req, profileUpdateSchema)));
});
