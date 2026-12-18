import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { publishJob } from "@/server/publishing/queue";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await rateLimit(ctx, "publish");
  return ok(await publishJob(ctx, (await params).id));
});
