import "server-only";
import type { JobStatus, PlatformKey, PublishErrorCode, QueueJob, ResultStatus } from "@/core/types";
import type { StudioContext } from "../auth";
import { ApiError, dbError, notFound } from "../http";
import { triggerJob } from "./enqueue";

const SELECT =
  "id, dev_log_id, status, scheduled_for, triggered_at, created_at, finished_at, dev_logs(title, game_id, games(title)), publishing_results(id, destination_id, status, attempts, external_url, error_code, error_message, last_attempt_at, destinations(label, connections(platform_key)))";

type Row = {
  id: string; dev_log_id: string; status: JobStatus; scheduled_for: string | null; triggered_at: string | null;
  created_at: string; finished_at: string | null;
  dev_logs: { title: string; game_id: string; games: { title: string } | null } | null;
  publishing_results: {
    id: string; destination_id: string; status: ResultStatus; attempts: number; external_url: string | null;
    error_code: string | null; error_message: string | null; last_attempt_at: string | null;
    destinations: { label: string; connections: { platform_key: string } | null } | null;
  }[];
};

function toJob(r: Row): QueueJob {
  return {
    id: r.id,
    devLogId: r.dev_log_id,
    devLogTitle: r.dev_logs?.title ?? "Deleted log",
    gameId: r.dev_logs?.game_id ?? "",
    gameTitle: r.dev_logs?.games?.title ?? "",
    status: r.status,
    scheduledFor: r.scheduled_for,
    triggeredAt: r.triggered_at,
    createdAt: r.created_at,
    finishedAt: r.finished_at,
    results: (r.publishing_results ?? []).map((x) => ({
      id: x.id,
      destinationId: x.destination_id,
      destinationLabel: x.destinations?.label ?? "Removed destination",
      platformKey: (x.destinations?.connections?.platform_key ?? "webhook") as PlatformKey,
      status: x.status,
      attempts: x.attempts,
      externalUrl: x.external_url,
      errorCode: x.error_code as PublishErrorCode | null,
      errorMessage: x.error_message,
      lastAttemptAt: x.last_attempt_at,
    })),
  };
}

export async function listQueue(ctx: StudioContext, opts: { limit?: number } = {}): Promise<QueueJob[]> {
  const { data, error } = await ctx.db
    .from("publishing_queue")
    .select(SELECT)
    .eq("studio_id", ctx.studioId)
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 100);
  if (error) dbError(error, "Queue");
  return (data as unknown as Row[]).map(toJob);
}

async function getJob(ctx: StudioContext, id: string): Promise<QueueJob> {
  const { data, error } = await ctx.db.from("publishing_queue").select(SELECT).eq("id", id).eq("studio_id", ctx.studioId).maybeSingle();
  if (error) dbError(error, "Queue job");
  if (!data) throw notFound("Queue job");
  return toJob(data as unknown as Row);
}

/** Publish: send publish.requested for one pending job (ignores its schedule). */
export async function publishJob(ctx: StudioContext, id: string): Promise<QueueJob> {
  const job = await getJob(ctx, id);
  if (job.status !== "pending") throw new ApiError(409, "invalid_state", "Only pending jobs can be published");
  await triggerJob(ctx, id, null);
  return getJob(ctx, id);
}

/** Publish all: one event per pending, unscheduled, untriggered job, oldest first. */
export async function publishAll(ctx: StudioContext): Promise<{ triggered: number }> {
  const { data, error } = await ctx.db
    .from("publishing_queue")
    .select("id")
    .eq("studio_id", ctx.studioId)
    .eq("status", "pending")
    .is("scheduled_for", null)
    .is("triggered_at", null)
    .order("created_at", { ascending: true });
  if (error) dbError(error, "Queue");
  for (const j of data) await triggerJob(ctx, j.id, null);
  return { triggered: data.length };
}

/** Retry: failed results go back to pending and the job is sent again. Succeeded ones are untouched. */
export async function retryJob(ctx: StudioContext, id: string): Promise<QueueJob> {
  const job = await getJob(ctx, id);
  const failed = job.results.filter((r) => r.status === "failed").map((r) => r.id);
  if (failed.length === 0) throw new ApiError(409, "invalid_state", "Nothing to retry");
  const { error } = await ctx.db
    .from("publishing_results")
    .update({ status: "pending", error_code: null, error_message: null })
    .in("id", failed);
  if (error) dbError(error, "Queue results");
  await ctx.db.from("publishing_queue").update({ status: "pending", finished_at: null }).eq("id", id);
  await ctx.db.from("dev_logs").update({ status: "queued" }).eq("id", job.devLogId).neq("status", "published");
  await triggerJob(ctx, id, null);
  return getJob(ctx, id);
}

/** Cancel: allowed while any result is pending. Already-published results stay. */
export async function cancelJob(ctx: StudioContext, id: string): Promise<QueueJob> {
  const job = await getJob(ctx, id);
  if (!job.results.some((r) => r.status === "pending")) {
    throw new ApiError(409, "invalid_state", "This job has nothing left to cancel");
  }
  await ctx.db.from("publishing_results").update({ status: "skipped" }).eq("queue_id", id).eq("status", "pending");
  await ctx.db.from("publishing_queue").update({ status: "cancelled", finished_at: new Date().toISOString() }).eq("id", id);
  const anyPublished = job.results.some((r) => r.status === "succeeded");
  await ctx.db.from("dev_logs").update({ status: anyPublished ? "partial" : "draft" }).eq("id", job.devLogId).neq("status", "published");
  return getJob(ctx, id);
}
