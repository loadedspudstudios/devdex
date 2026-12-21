import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { completeUpload } from "@/server/services/media";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  return ok(await completeUpload(ctx, (await params).id));
});
