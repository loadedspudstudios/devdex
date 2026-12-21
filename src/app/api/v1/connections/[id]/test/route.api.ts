import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { testConnection } from "@/server/services/connections";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const ctx = await requireStudioRole(req, "editor");
  await rateLimit(ctx, "connections-test");
  return ok(await testConnection(ctx, (await params).id));
});
