import type { Platform, PlatformKey } from "@/core/types";
import { requireUser } from "@/server/auth";
import { dbError, ok, route } from "@/server/http";

export const GET = route(async (req) => {
  const { db } = await requireUser(req);
  const { data, error } = await db.from("platforms").select("*").order("key");
  if (error) dbError(error, "Platforms");
  const platforms: Platform[] = data.map((p) => ({
    key: p.key as PlatformKey,
    name: p.name,
    authType: p.auth_type as Platform["authType"],
    charLimit: p.char_limit,
    maxImages: p.max_images,
    enabled: p.enabled,
  }));
  return ok(platforms);
});
