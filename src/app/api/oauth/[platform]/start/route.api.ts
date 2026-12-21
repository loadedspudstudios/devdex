import { NextResponse } from "next/server";
import { PLATFORM_KEYS, type PlatformKey } from "@/core/types";
import { requireStudioRole } from "@/server/auth";
import { badRequest, ok, route } from "@/server/http";
import { getAdapter } from "@/server/adapters/registry";
import { createState } from "@/server/oauth-state";
import { serverEnv } from "@/server/env";

type Ctx = { params: Promise<{ platform: string }> };

/** Returns the platform's authorize URL. The client navigates there (fetch keeps the Bearer header). */
export const GET = route<Ctx>(async (req, { params }) => {
  const { platform } = await params;
  if (!(PLATFORM_KEYS as readonly string[]).includes(platform)) throw badRequest("Unknown platform");
  const adapter = getAdapter(platform as PlatformKey);
  if (!adapter.oauth) throw badRequest("This platform does not use OAuth");
  const ctx = await requireStudioRole(req, "editor");
  const state = createState(ctx.userId, ctx.studioId, platform);
  const redirectUri = `${serverEnv.appUrl}/api/oauth/${platform}/callback`;
  const url = adapter.oauth.authorizeUrl(state, redirectUri);
  if (new URL(req.url).searchParams.get("redirect") === "1") return NextResponse.redirect(url);
  return ok({ url });
});
