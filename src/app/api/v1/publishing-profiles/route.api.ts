import { profileSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { listProfiles, saveProfile } from "@/server/services/profiles";

export const GET = route(async (req) => ok(await listProfiles(await requireStudioRole(req))));

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await saveProfile(ctx, await parseJson(req, profileSchema)), 201);
});
