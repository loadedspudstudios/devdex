import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { StudioRole } from "@/core/types";
import { serverEnv } from "../env";
import { userClient, type Db } from "../db/user";
import { ApiError, forbidden } from "../http";

export interface AuthContext {
  userId: string;
  email: string | null;
  token: string;
  db: Db;
}

export interface StudioContext extends AuthContext {
  studioId: string;
  role: StudioRole;
}

const ROLE_RANK: Record<StudioRole, number> = { viewer: 0, editor: 1, owner: 2 };

function parseCookies(header: string | null): { name: string; value: string }[] {
  if (!header) return [];
  return header.split(";").flatMap((part) => {
    const i = part.indexOf("=");
    if (i < 0) return [];
    return [{ name: part.slice(0, i).trim(), value: decodeURIComponent(part.slice(i + 1).trim()) }];
  });
}

async function tokenFromRequest(req: Request): Promise<string | null> {
  const header = req.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) return header.slice(7).trim();
  // Web fallback: the @supabase/ssr cookie session.
  const cookies = parseCookies(req.headers.get("cookie"));
  if (cookies.length === 0) return null;
  const supabase = createServerClient(serverEnv.supabaseUrl, serverEnv.supabaseAnonKey, {
    cookies: { getAll: () => cookies, setAll: () => {} },
  });
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/** Verify the caller's Supabase access token (Bearer header on desktop, cookie on web). */
export async function requireUser(req: Request): Promise<AuthContext> {
  const token = await tokenFromRequest(req);
  if (!token) throw new ApiError(401, "unauthenticated", "Sign in to continue");
  const anon = createClient(serverEnv.supabaseUrl, serverEnv.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await anon.auth.getUser(token);
  if (error || !data.user) throw new ApiError(401, "unauthenticated", "Your session has expired. Sign in again");
  return { userId: data.user.id, email: data.user.email ?? null, token, db: userClient(token) };
}

/**
 * Resolve the studio for this request (X-Studio-Id header, else the profile's active studio)
 * and check the caller holds at least `minRole` in it. RLS enforces the same rule in the database.
 */
export async function requireStudioRole(
  req: Request,
  minRole: StudioRole = "viewer",
  auth?: AuthContext,
): Promise<StudioContext> {
  const ctx = auth ?? (await requireUser(req));
  let studioId = req.headers.get("x-studio-id");
  if (!studioId) {
    const { data: profile } = await ctx.db.from("profiles").select("active_studio_id").eq("id", ctx.userId).single();
    studioId = profile?.active_studio_id ?? null;
  }
  if (!studioId) throw forbidden("No active studio");
  const { data: member } = await ctx.db
    .from("studio_members")
    .select("role")
    .eq("studio_id", studioId)
    .eq("user_id", ctx.userId)
    .maybeSingle();
  if (!member) throw forbidden();
  if (ROLE_RANK[member.role] < ROLE_RANK[minRole]) {
    throw forbidden(`This action needs the ${minRole} role`);
  }
  return { ...ctx, studioId, role: member.role };
}
