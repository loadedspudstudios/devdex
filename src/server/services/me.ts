import "server-only";
import type { Me, Preferences, Studio, StudioRole, StudioSettings } from "@/core/types";
import type { ProfileUpdateInput, StudioUpdateInput } from "@/core/schemas";
import type { AuthContext, StudioContext } from "../auth";
import { dbError, forbidden } from "../http";
import type { Json, TablesUpdate } from "../db/types";

export async function getMe(ctx: AuthContext): Promise<Me> {
  const [{ data: profile, error: pErr }, { data: memberships, error: mErr }] = await Promise.all([
    ctx.db.from("profiles").select("display_name, active_studio_id, preferences").eq("id", ctx.userId).single(),
    ctx.db.from("studio_members").select("role, studios(id, name, slug, settings)").eq("user_id", ctx.userId),
  ]);
  if (pErr) dbError(pErr, "Profile");
  if (mErr) dbError(mErr, "Studios");
  const studios: Studio[] = (memberships ?? []).flatMap((m) =>
    m.studios
      ? [{
          id: m.studios.id,
          name: m.studios.name,
          slug: m.studios.slug,
          role: m.role as StudioRole,
          settings: (m.studios.settings ?? {}) as StudioSettings,
        }]
      : [],
  );
  const active = studios.find((s) => s.id === profile.active_studio_id) ?? studios[0];
  if (!active) throw forbidden("No studio found for this account");
  return {
    id: ctx.userId,
    email: ctx.email,
    displayName: profile.display_name,
    activeStudio: active,
    studios,
    preferences: (profile.preferences ?? {}) as Preferences,
  };
}

export async function updateMe(ctx: AuthContext, input: ProfileUpdateInput): Promise<Me> {
  const patch: TablesUpdate<"profiles"> = {};
  if (input.displayName !== undefined) patch.display_name = input.displayName ?? null;
  if (input.activeStudioId) patch.active_studio_id = input.activeStudioId;
  if (input.preferences) {
    const { data } = await ctx.db.from("profiles").select("preferences").eq("id", ctx.userId).single();
    patch.preferences = { ...((data?.preferences ?? {}) as Preferences), ...input.preferences } as NonNullable<Json>;
  }
  if (Object.keys(patch).length > 0) {
    const { error } = await ctx.db.from("profiles").update(patch).eq("id", ctx.userId);
    if (error) dbError(error, "Profile");
  }
  return getMe(ctx);
}

export async function updateStudio(ctx: StudioContext, input: StudioUpdateInput): Promise<void> {
  if (ctx.role !== "owner") throw forbidden("Only the studio owner can change studio settings");
  const patch: TablesUpdate<"studios"> = {};
  if (input.name) patch.name = input.name;
  if (input.settings) {
    const { data } = await ctx.db.from("studios").select("settings").eq("id", ctx.studioId).single();
    patch.settings = { ...((data?.settings ?? {}) as StudioSettings), ...input.settings } as NonNullable<Json>;
  }
  const { error } = await ctx.db.from("studios").update(patch).eq("id", ctx.studioId);
  if (error) dbError(error, "Studio");
}
