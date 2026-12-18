import { gameUpdateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { deleteGame, getGame, updateGame } from "@/server/services/games";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req);
  return ok(await getGame(ctx, (await params).id));
});

export const PATCH = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await updateGame(ctx, (await params).id, await parseJson(req, gameUpdateSchema)));
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteGame(ctx, (await params).id);
  return ok({ deleted: true });
});
