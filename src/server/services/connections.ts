import "server-only";
import type { Connection, Destination, PlatformKey } from "@/core/types";
import type { ConnectionCreateInput, DestinationCreateInput } from "@/core/schemas";
import { connectionCreateSchema, destinationCreateSchema, destinationUpdateSchema, redditTargetSchema } from "@/core/schemas";
import type { StudioContext } from "../auth";
import { ApiError, badRequest, dbError, notFound } from "../http";
import { getAdapter } from "../adapters/registry";
import { loadCredentials, maskSecret, saveCredentials } from "../publishing/credentials";
import { assertSafeOutboundUrl, UnsafeUrlError } from "../net/safe-url";
import { serviceClient } from "../db/service";
import type { DecryptedCredentials } from "../adapters/types";
import type { Json } from "../db/types";

type ConnRow = {
  id: string; platform_key: string; display_name: string; account_handle: string | null; status: string;
  expires_at: string | null; last_checked_at: string | null; last_error: string | null; created_at: string;
  destinations: { id: string; connection_id: string; label: string; target: unknown; enabled: boolean }[];
};

function toConnection(r: ConnRow): Connection {
  return {
    id: r.id,
    platformKey: r.platform_key as PlatformKey,
    displayName: r.display_name,
    accountHandle: r.account_handle,
    status: r.status as Connection["status"],
    expiresAt: r.expires_at,
    lastCheckedAt: r.last_checked_at,
    lastError: r.last_error,
    createdAt: r.created_at,
    destinations: (r.destinations ?? []).map((d) => ({
      id: d.id,
      connectionId: d.connection_id,
      platformKey: r.platform_key as PlatformKey,
      label: d.label,
      target: (d.target ?? {}) as Record<string, unknown>,
      enabled: d.enabled,
    })),
  };
}

export async function listConnections(ctx: StudioContext): Promise<Connection[]> {
  const { data, error } = await ctx.db
    .from("connections")
    .select("*, destinations(*)")
    .eq("studio_id", ctx.studioId)
    .order("created_at");
  if (error) dbError(error, "Connections");
  return (data as unknown as ConnRow[]).map(toConnection);
}

export async function getConnection(ctx: StudioContext, id: string): Promise<Connection> {
  const { data, error } = await ctx.db.from("connections").select("*, destinations(*)").eq("id", id).eq("studio_id", ctx.studioId).maybeSingle();
  if (error) dbError(error, "Connection");
  if (!data) throw notFound("Connection");
  return toConnection(data as unknown as ConnRow);
}

async function insertConnection(
  ctx: StudioContext,
  row: { platform_key: PlatformKey; display_name: string; account_handle: string | null; scopes?: string[]; expires_at?: string | null },
  creds: DecryptedCredentials,
  destination?: { label: string; target: Record<string, unknown> },
): Promise<Connection> {
  const { data, error } = await ctx.db
    .from("connections")
    .insert({ studio_id: ctx.studioId, created_by: ctx.userId, status: "active", last_checked_at: new Date().toISOString(), ...row })
    .select("id")
    .single();
  if (error) dbError(error, "Connection");
  try {
    await saveCredentials(data.id, creds);
  } catch (err) {
    await ctx.db.from("connections").delete().eq("id", data.id);
    throw err;
  }
  if (destination) {
    const { error: dErr } = await ctx.db.from("destinations").insert({
      studio_id: ctx.studioId,
      connection_id: data.id,
      label: destination.label,
      target: destination.target as NonNullable<Json>,
    });
    if (dErr) dbError(dErr, "Destination");
  }
  return getConnection(ctx, data.id);
}

/** Connect a webhook-style platform. The credentials are verified before anything is stored. */
export async function createConnection(ctx: StudioContext, raw: ConnectionCreateInput): Promise<Connection> {
  const input = connectionCreateSchema.parse(raw);
  if (input.platformKey === "discord") {
    const creds = { webhookUrl: input.webhookUrl };
    const test = await getAdapter("discord").testConnection({ credentials: creds, fetchMedia: noMedia });
    if (!test.ok) throw badRequest(`Discord rejected the webhook: ${test.message ?? "unknown error"}`);
    return insertConnection(
      ctx,
      { platform_key: "discord", display_name: input.displayName, account_handle: maskSecret(input.webhookUrl) },
      creds,
      { label: input.destinationLabel || input.displayName, target: { guildId: test.details?.guildId, channelId: test.details?.channelId } },
    );
  }
  try {
    await assertSafeOutboundUrl(input.url);
  } catch (err) {
    if (err instanceof UnsafeUrlError) throw badRequest(err.message);
    throw err;
  }
  const creds = { url: input.url, signingSecret: input.signingSecret };
  return insertConnection(
    ctx,
    { platform_key: "webhook", display_name: input.displayName, account_handle: `${new URL(input.url).host} ${maskSecret(input.url)}` },
    creds,
    { label: input.destinationLabel || input.displayName, target: {} },
  );
}

/** Create a connection from a completed OAuth flow (Reddit, later X, LinkedIn, Meta). */
export async function createOAuthConnection(ctx: StudioContext, platform: PlatformKey, creds: DecryptedCredentials): Promise<Connection> {
  const adapter = getAdapter(platform);
  const test = await adapter.testConnection({ credentials: creds, fetchMedia: noMedia });
  const scopes = typeof creds.scope === "string" ? creds.scope.split(/[\s,]+/) : undefined;
  return insertConnection(
    ctx,
    {
      platform_key: platform,
      display_name: test.account ?? platform,
      account_handle: test.account ?? null,
      scopes,
      expires_at: typeof creds.expiresAt === "string" ? creds.expiresAt : null,
    },
    creds,
  );
}

const noMedia = async (): Promise<Blob> => {
  throw new Error("No media during a connection test");
};

export async function deleteConnection(ctx: StudioContext, id: string): Promise<void> {
  const { data, error } = await ctx.db.from("connections").delete().eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) {
    if (error.code === "23503") throw new ApiError(409, "in_use", "This connection has publish history; disable its destinations instead");
    dbError(error, "Connection");
  }
  if (!data?.length) throw notFound("Connection");
}

/** Verify stored credentials with the platform and update the health LED. */
export async function testConnection(ctx: StudioContext, id: string): Promise<Connection & { testMessage?: string }> {
  const conn = await getConnection(ctx, id);
  const adapter = getAdapter(conn.platformKey);
  let creds = await loadCredentials(id);
  if (adapter.refreshCredentials && typeof creds.expiresAt === "string" && Date.parse(creds.expiresAt) < Date.now() + 60_000) {
    try {
      creds = await adapter.refreshCredentials(creds);
      await saveCredentials(id, creds);
    } catch {
      /* fall through to the test, which will report the failure */
    }
  }
  const result = await adapter.testConnection({ credentials: creds, fetchMedia: noMedia });
  await serviceClient()
    .from("connections")
    .update({
      status: result.ok ? "active" : "error",
      last_checked_at: new Date().toISOString(),
      last_error: result.ok ? null : (result.message ?? "Test failed"),
      expires_at: typeof creds.expiresAt === "string" ? creds.expiresAt : conn.expiresAt,
    })
    .eq("id", id)
    .eq("studio_id", ctx.studioId);
  return { ...(await getConnection(ctx, id)), testMessage: result.message };
}

function normaliseTarget(platform: PlatformKey, target: Record<string, unknown>): Record<string, unknown> {
  if (platform === "reddit") {
    const parsed = redditTargetSchema.safeParse(target);
    if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid subreddit");
    return parsed.data;
  }
  return target;
}

export async function createDestination(ctx: StudioContext, raw: DestinationCreateInput): Promise<Destination> {
  const input = destinationCreateSchema.parse(raw);
  const conn = await getConnection(ctx, input.connectionId);
  const target = normaliseTarget(conn.platformKey, input.target);
  const { data, error } = await ctx.db
    .from("destinations")
    .insert({ studio_id: ctx.studioId, connection_id: conn.id, label: input.label, target: target as NonNullable<Json> })
    .select("*")
    .single();
  if (error) dbError(error, "Destination");
  return { id: data.id, connectionId: conn.id, platformKey: conn.platformKey, label: data.label, target, enabled: data.enabled };
}

export async function updateDestination(ctx: StudioContext, id: string, raw: unknown): Promise<void> {
  const input = destinationUpdateSchema.parse(raw);
  const { data: existing } = await ctx.db.from("destinations").select("connections(platform_key)").eq("id", id).eq("studio_id", ctx.studioId).maybeSingle();
  if (!existing) throw notFound("Destination");
  const patch: { label?: string; target?: NonNullable<Json>; enabled?: boolean } = {};
  if (input.label !== undefined) patch.label = input.label;
  if (input.enabled !== undefined) patch.enabled = input.enabled;
  if (input.target !== undefined) {
    patch.target = normaliseTarget((existing.connections?.platform_key ?? "webhook") as PlatformKey, input.target) as NonNullable<Json>;
  }
  const { error } = await ctx.db.from("destinations").update(patch).eq("id", id).eq("studio_id", ctx.studioId);
  if (error) dbError(error, "Destination");
}

export async function deleteDestination(ctx: StudioContext, id: string): Promise<void> {
  const { data, error } = await ctx.db.from("destinations").delete().eq("id", id).eq("studio_id", ctx.studioId).select("id");
  if (error) dbError(error, "Destination");
  if (!data?.length) throw notFound("Destination");
}
