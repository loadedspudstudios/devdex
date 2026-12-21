import { devLogUpdateSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { deleteDevLog, getDevLog, updateDevLog } from "@/server/services/devLogs";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req);
  return ok(await getDevLog(ctx, (await params).id));
});

export const PATCH = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await updateDevLog(ctx, (await params).id, await parseJson(req, devLogUpdateSchema)));
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteDevLog(ctx, (await params).id);
  return ok({ deleted: true });
});
