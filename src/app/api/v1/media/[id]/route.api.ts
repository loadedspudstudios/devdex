import { mediaUpdateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { deleteMedia, updateMedia } from "@/server/services/media";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  const { altText } = await parseJson(req, mediaUpdateSchema);
  await updateMedia(ctx, (await params).id, altText);
  return ok({ updated: true });
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteMedia(ctx, (await params).id);
  return ok({ deleted: true });
});
