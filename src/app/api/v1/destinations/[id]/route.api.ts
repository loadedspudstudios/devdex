import { destinationUpdateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { deleteDestination, updateDestination } from "@/server/services/connections";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await updateDestination(ctx, (await params).id, await parseJson(req, destinationUpdateSchema));
  return ok({ updated: true });
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteDestination(ctx, (await params).id);
  return ok({ deleted: true });
});
