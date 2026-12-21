import { previewRequestSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { previewPost } from "@/server/publishing/preview";

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req);
  return ok(await previewPost(ctx, await parseJson(req, previewRequestSchema)));
});
