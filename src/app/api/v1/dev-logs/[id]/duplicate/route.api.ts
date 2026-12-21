import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { duplicateDevLog } from "@/server/services/devLogs";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await duplicateDevLog(ctx, (await params).id), 201);
});
