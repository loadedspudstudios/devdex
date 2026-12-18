import { uploadRequestSchema } from "@/core/schemas";
import { requireStudioRole } from "@/server/auth";
import { ok, parseJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { createUpload } from "@/server/services/media";

export const POST = route(async (req) => {
  const ctx = await requireStudioRole(req, "editor");
  await rateLimit(ctx, "media-upload", 60);
  return ok(await createUpload(ctx, await parseJson(req, uploadRequestSchema)), 201);
});
