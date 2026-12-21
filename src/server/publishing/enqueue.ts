import "server-only";
import { createHash } from "node:crypto";
import type { PublishRequest } from "@/core/schemas";
import { publishRequestSchema, queueableTitle } from "@/core/schemas";
import type { StudioContext } from "../auth";
import { ApiError, badRequest, dbError, notFound } from "../http";
import { getAdapter } from "../adapters/registry";
import type { ValidationIssue } from "../adapters/types";
import { loadLogForPublish } from "./load";
import { sendPublishRequested } from "./events";

interface DestRow {
  id: string;
  label: string;
  target: unknown;
  enabled: boolean;
  connections: { id: string; platform_key: string; status: string; platforms: { enabled: boolean; name: string } | null } | null;
}

export async function resolveDestinations(ctx: StudioContext, destinationIds?: string[], profileId?: string): Promise<DestRow[]> {
  let ids = destinationIds ?? [];
  if (profileId) {
    const { data, error } = await ctx.db
      .from("publishing_profile_destinations")
      .select("destination_id")
      .eq("profile_id", profileId)
      .eq("studio_id", ctx.studioId);
    if (error) dbError(error, "Publishing profile");
    ids = [...new Set([...ids, ...data.map((d) => d.destination_id)])];
  }
  if (ids.length === 0) throw badRequest("Pick at least one destination");
  const { data, error } = await ctx.db
    .from("destinations")
    .select("id, label, target, enabled, connections(id, platform_key, status, platforms(enabled, name))")
    .in("id", ids)
    .eq("studio_id", ctx.studioId);
  if (error) dbError(error, "Destinations");
  const rows = data as unknown as DestRow[];
  if (rows.length !== ids.length) throw badRequest("A destination was not found in this studio");
  return rows;
}

export interface EnqueueResult {
  queueId: string;
  status: "pending";
  scheduledFor: string | null;
  triggered: boolean;
  duplicate: boolean;
}

/**
 * POST /publish: validate against every chosen adapter, then create one queue job plus one
 * result row per destination, and send the publish event (now, scheduled, or not at all).
 */
export async function enqueuePublish(ctx: StudioContext, raw: PublishRequest): Promise<EnqueueResult> {
  const input = publishRequestSchema.parse(raw);
  const loaded = await loadLogForPublish(ctx.db, input.devLogId);
  if (!loaded) throw notFound("Dev log");
  const title = queueableTitle.safeParse(loaded.log.title);
  if (!title.success) throw badRequest(title.error.issues[0].message);

  const destinations = await resolveDestinations(ctx, input.destinationIds, input.profileId);
  const blocking: { destination: string; issues: ValidationIssue[] }[] = [];
  for (const d of destinations) {
    const platform = d.connections?.platform_key ?? "";
    const issues: ValidationIssue[] = [];
    if (!d.enabled) issues.push({ level: "error", message: "This destination is disabled" });
    if (!d.connections?.platforms?.enabled) issues.push({ level: "error", message: `${d.connections?.platforms?.name ?? platform} publishing is not enabled yet` });
    if (d.connections && d.connections.status !== "active") issues.push({ level: "error", message: "Reconnect this account first" });
    if (d.connections?.platforms?.enabled) {
      const adapter = getAdapter(platform);
      const post = adapter.render(loaded.log, loaded.game, d.target);
      issues.push(...adapter.validate(post, d.target));
    }
    const errors = issues.filter((i) => i.level === "error");
    if (errors.length) blocking.push({ destination: d.label, issues: errors });
  }
  if (blocking.length) {
    throw new ApiError(400, "validation", `${blocking[0].destination}: ${blocking[0].issues[0].message}`, blocking);
  }

  const destIds = destinations.map((d) => d.id).sort();
  const minute = new Date().toISOString().slice(0, 16);
  const idempotencyKey = createHash("sha256").update(`${input.devLogId}|${destIds.join(",")}|${minute}`).digest("hex");

  const { data: existing } = await ctx.db.from("publishing_queue").select("id, scheduled_for").eq("idempotency_key", idempotencyKey).maybeSingle();
  if (existing) {
    return { queueId: existing.id, status: "pending", scheduledFor: existing.scheduled_for, triggered: false, duplicate: true };
  }

  const scheduledFor = input.scheduledFor ?? null;
  const { data: job, error } = await ctx.db
    .from("publishing_queue")
    .insert({
      studio_id: ctx.studioId,
      dev_log_id: input.devLogId,
      status: "pending",
      scheduled_for: scheduledFor,
      requested_by: ctx.userId,
      idempotency_key: idempotencyKey,
    })
    .select("id")
    .single();
  if (error) dbError(error, "Queue job");

  const { error: rErr } = await ctx.db
    .from("publishing_results")
    .insert(destIds.map((destination_id) => ({ studio_id: ctx.studioId, queue_id: job.id, destination_id })));
  if (rErr) {
    await ctx.db.from("publishing_queue").delete().eq("id", job.id);
    dbError(rErr, "Queue results");
  }
  await ctx.db.from("dev_logs").update({ status: "queued" }).eq("id", input.devLogId);

  const trigger = input.publishNow || !!scheduledFor;
  if (trigger) await triggerJob(ctx, job.id, scheduledFor);
  return { queueId: job.id, status: "pending", scheduledFor, triggered: trigger, duplicate: false };
}

export async function triggerJob(ctx: StudioContext, queueId: string, scheduledFor: string | null): Promise<void> {
  await sendPublishRequested(queueId, scheduledFor);
  await ctx.db.from("publishing_queue").update({ triggered_at: new Date().toISOString() }).eq("id", queueId);
}
