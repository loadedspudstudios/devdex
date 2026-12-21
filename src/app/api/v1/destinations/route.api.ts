import { destinationCreateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { createDestination, listConnections } from "@/server/services/connections";

export const GET = route(async (req) => {
  const connections = await listConnections(await requireStudioRole(req));
  return ok(connections.flatMap((c) => c.destinations));
});

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await createDestination(ctx, await parseJson(req, destinationCreateSchema)), 201);
});
