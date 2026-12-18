import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { listMedia } from "@/server/services/media";

export const GET = route(async (req) => ok(await listMedia(await requireStudioRole(req))));
