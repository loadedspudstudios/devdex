import { publishRequestSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { enqueuePublish } from "@/server/publishing/enqueue";

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  await rateLimit(ctx, "publish");
  return ok(await enqueuePublish(ctx, await parseJson(req, publishRequestSchema)), 202);
});
