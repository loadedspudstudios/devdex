import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { publishAll } from "@/server/publishing/queue";

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  await rateLimit(ctx, "publish");
  return ok(await publishAll(ctx));
});
