import { requireStudioRole } from "@/server/auth";
import { ok, route } from "@/server/http";
import { listQueue } from "@/server/publishing/queue";

export const GET = route(async (req) => ok(await listQueue(await requireStudioRole(req))));
