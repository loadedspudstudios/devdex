import { NextResponse } from "next/server";
import type { PlatformKey } from "@/core/types";
import { getAdapter } from "@/server/adapters/registry";
import { verifyState } from "@/server/oauth-state";
import { serverEnv } from "@/server/env";
import { serviceClient } from "@/server/db/service";
import { createOAuthConnection } from "@/server/services/connections";
import { redact } from "@/server/redact";
import type { StudioContext } from "@/server/auth";

type Ctx = { params: Promise<{ platform: string }> };

function back(status: "connected" | "error", message?: string) {
  const url = new URL("/connections", serverEnv.appUrl);
  url.searchParams.set("oauth", status);
  if (message) url.searchParams.set("message", message.slice(0, 200));
  return NextResponse.redirect(url);
}

/**
 * OAuth redirect target. The signed state proves which user and studio started the flow, so
 * this handler works without a session cookie (also from the desktop deep-link flow).
 */
export async function GET(req: Request, { params }: Ctx) {
  const { platform } = await params;
  const url = new URL(req.url);
  const state = verifyState(url.searchParams.get("state") ?? "", platform);
  if (!state) return back("error", "The sign-in link expired. Try connecting again.");
  const error = url.searchParams.get("error");
  if (error) return back("error", error === "access_denied" ? "Access was declined." : error);
  const code = url.searchParams.get("code");
  if (!code) return back("error", "No authorization code returned.");
  try {
    const db = serviceClient();
    const { data: member } = await db
      .from("studio_members")
      .select("role")
      .eq("studio_id", state.studioId)
      .eq("user_id", state.userId)
      .maybeSingle();
    if (!member || member.role === "viewer") return back("error", "You no longer have edit access to that studio.");
    const adapter = getAdapter(platform as PlatformKey);
    const creds = await adapter.oauth!.exchangeCode(code, `${serverEnv.appUrl}/api/oauth/${platform}/callback`);
    // Service client is safe here: the studio and role were verified from the signed state above.
    const ctx: StudioContext = { userId: state.userId, email: null, token: "", db, studioId: state.studioId, role: member.role };
    await createOAuthConnection(ctx, platform as PlatformKey, creds);
    return back("connected");
  } catch (err) {
    return back("error", redact(err instanceof Error ? err.message : "Connection failed"));
  }
}
