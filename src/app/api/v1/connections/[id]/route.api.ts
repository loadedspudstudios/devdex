import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { deleteConnection } from "@/server/services/connections";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await deleteConnection(ctx, (await params).id);
  return ok({ deleted: true });
});
