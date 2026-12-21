import { connectionCreateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { createConnection, listConnections } from "@/server/services/connections";

export const GET = route(async (req) => ok(await listConnections(await requireStudioRole(req))));

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  await rateLimit(ctx, "connections-test");
  return ok(await createConnection(ctx, await parseJson(req, connectionCreateSchema)), 201);
});
