import { gameReorderSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { reorderGames } from "@/server/services/games";

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  const { ids } = await parseJson(req, gameReorderSchema);
  await reorderGames(ctx, ids);
  return ok({ reordered: ids.length });
});
