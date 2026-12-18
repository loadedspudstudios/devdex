import { devLogCreateSchema, devLogListQuerySchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, parseQuery, route } from "@/server/http";
import { createDevLog, listDevLogs } from "@/server/services/devLogs";

export const GET = route(async (req) => {
  const ctx = await requireStudioRole(req);
  return ok(await listDevLogs(ctx, parseQuery(req, devLogListQuerySchema)));
});

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await createDevLog(ctx, await parseJson(req, devLogCreateSchema)), 201);
});
