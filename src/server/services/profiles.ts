import "server-only";
import type { PublishingProfile } from "@/core/types";
import type { ProfileInput } from "@/core/schemas";
import { profileSchema } from "@/core/schemas";
import type { StudioContext } from "../auth";
import { badRequest, dbError, notFound } from "../http";

type Row = { id: string; name: string; game_id: string | null; publishing_profile_destinations: { destination_id: string }[] };

const toProfile = (r: Row): PublishingProfile => ({
  id: r.id,
  name: r.name,
  gameId: r.game_id,
  destinationIds: (r.publishing_profile_destinations ?? []).map((d) => d.destination_id),
});

export async function listProfiles(ctx: StudioContext): Promise<PublishingProfile[]> {
  const { data, error } = await ctx.db
    .from("publishing_profiles")
    .select("id, name, game_id, publishing_profile_destinations(destination_id)")
    .eq("studio_id", ctx.studioId)
    .order("name");
  if (error) dbError(error, "Publishing profiles");
  return (data as Row[]).map(toProfile);
}

async function setDestinations(ctx: StudioContext, profileId: string, ids: string[]) {
  if (ids.length) {
    const { data } = await ctx.db.from("destinations").select("id").in("id", ids).eq("studio_id", ctx.studioId);
    if ((data?.length ?? 0) !== new Set(ids).size) throw badRequest("A destination was not found in this studio");
  }
  await ctx.db.from("publishing_profile_destinations").delete().eq("profile_id", profileId);
  if (ids.length) {
    const { error } = await ctx.db
      .from("publishing_profile_destinations")
      .insert([...new Set(ids)].map((destination_id) => ({ profile_id: profileId, destination_id, studio_id: ctx.studioId })));
    if (error) dbError(error, "Profile destinations");
  }
}

export async function saveProfile(ctx: StudioContext, raw: ProfileInput, id?: string): Promise<PublishingProfile> {
  const input = profileSchema.parse(raw);
  let profileId = id;
  if (profileId) {
    const { data, error } = await ctx.db
      .from("publishing_profiles")
      .update({ name: input.name, game_id: input.gameId ?? null })
      .eq("id", profileId)
      .eq("studio_id", ctx.studioId)
      .select("id");
    if (error) dbError(error, "Publishing profile");
    if (!data?.length) throw notFound("Publishing profile");
  } else {
    const { data, error } = await ctx.db
      .from("publishing_profiles")
      .insert({ studio_id: ctx.studioId, name: input.name, game_id: input.gameId ?? null })
      .select("id")
      .single();
    if (error) dbError(error, "Publishing profile");
    profileId = data.id;
  }
  await setDestinations(ctx, profileId, input.destinationIds);
  const all = await listProfiles(ctx);
  return all.find((p) => p.id === profileId)!;
}

export async function deleteProfile(ctx: StudioContext, id: string): Promise<void> {
  const { data, error } = await ctx.db.from("publishing_profiles").delete().eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) dbError(error, "Publishing profile");
  if (!data?.length) throw notFound("Publishing profile");
}
