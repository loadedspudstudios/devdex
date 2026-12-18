import { profileSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { deleteProfile, saveProfile } from "@/server/services/profiles";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await saveProfile(ctx, await parseJson(req, profileSchema), (await params).id));
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteProfile(ctx, (await params).id);
  return ok({ deleted: true });
});
