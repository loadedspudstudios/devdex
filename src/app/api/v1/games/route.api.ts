import { gameCreateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { createGame, listGames } from "@/server/services/games";

export const GET = route(async (req) => {
  const ctx = await requireStudioRole(req);
  const includeArchived = new URL(req.url).searchParams.get("archived") === "1";
  return ok(await listGames(ctx, { includeArchived }));
});

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await createGame(ctx, await parseJson(req, gameCreateSchema)), 201);
});
