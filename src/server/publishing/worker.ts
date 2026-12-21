import "server-only";
import type { JobStatus, DevLogStatus } from "@/core/types";
import { serviceClient } from "../db/service";
import { getAdapter } from "../adapters/registry";
import type { PublishOutcome, MediaRef } from "../adapters/types";
import { loadLogForPublish } from "./load";
import { loadCredentials, saveCredentials } from "./credentials";
import { redact, redactObject } from "../redact";
import type { Json } from "../db/types";

export type AttemptOutcome = PublishOutcome | { skipped: true; reason: string };

export const MAX_ATTEMPTS = 5;

/** Backoff for retryable failures: honour Retry-After, otherwise 30s, 60s, 120s, 240s. */
export function backoffSeconds(outcome: PublishOutcome, attempt: number): number {
  if (!outcome.ok && outcome.retryAfterSeconds) return Math.min(outcome.retryAfterSeconds, 3600);
  return Math.min(30 * 2 ** attempt, 1800);
}

/** Fan-out step: mark the job running and return the results that still need publishing. */
export async function startJob(queueId: string): Promise<{ cancelled: boolean; results: { resultId: string; platformKey: string; connectionId: string }[] }> {
  const db = serviceClient();
  const { data: job } = await db.from("publishing_queue").select("id, status, dev_log_id").eq("id", queueId).maybeSingle();
  if (!job || job.status === "cancelled") return { cancelled: true, results: [] };
  const { data: rows } = await db
    .from("publishing_results")
    .select("id, status, destinations(connection_id, connections(platform_key))")
    .eq("queue_id", queueId)
    .in("status", ["pending", "failed"]);
  const results = (rows ?? []).map((r) => ({
    resultId: r.id,
    platformKey: r.destinations?.connections?.platform_key ?? "",
    connectionId: r.destinations?.connection_id ?? "",
  }));
  if (results.length > 0) {
    await db.from("publishing_results").update({ status: "pending" }).in("id", results.map((r) => r.resultId));
    await db.from("publishing_queue").update({ status: "running", started_at: new Date().toISOString(), finished_at: null }).eq("id", queueId);
    await db.from("dev_logs").update({ status: "publishing" }).eq("id", job.dev_log_id);
  }
  return { cancelled: false, results };
}

/**
 * One publish attempt for one destination. Never throws for platform failures: it returns the
 * classified outcome so the caller records it and decides whether to retry.
 */
export async function attemptPublish(resultId: string): Promise<AttemptOutcome> {
  const db = serviceClient();
  const { data: r } = await db
    .from("publishing_results")
    .select("id, status, external_id, attempts, queue_id, destination_id, publishing_queue(status, dev_log_id), destinations(id, target, enabled, connection_id, connections(id, platform_key, status))")
    .eq("id", resultId)
    .maybeSingle();
  if (!r) return { skipped: true, reason: "Result no longer exists" };
  if (r.status === "succeeded" || r.external_id) return { skipped: true, reason: "Already published" };
  if (r.publishing_queue?.status === "cancelled") return { skipped: true, reason: "Job cancelled" };
  const conn = r.destinations?.connections;
  if (!conn || !r.destinations) return { ok: false, code: "validation", message: "Destination was removed", retryable: false };

  await db
    .from("publishing_results")
    .update({ status: "running", attempts: r.attempts + 1, last_attempt_at: new Date().toISOString() })
    .eq("id", resultId);

  const adapter = getAdapter(conn.platform_key);
  const loaded = await loadLogForPublish(db, r.publishing_queue!.dev_log_id, { signMedia: true });
  if (!loaded) return { ok: false, code: "validation", message: "Dev log was deleted", retryable: false };

  let credentials = await loadCredentials(conn.id);
  if (adapter.refreshCredentials && typeof credentials.expiresAt === "string" && Date.parse(credentials.expiresAt) < Date.now() + 5 * 60_000) {
    try {
      credentials = await adapter.refreshCredentials(credentials);
      await saveCredentials(conn.id, credentials);
      await db.from("connections").update({ expires_at: String(credentials.expiresAt), status: "active" }).eq("id", conn.id);
    } catch (err) {
      return { ok: false, code: "auth_expired", message: redact(err instanceof Error ? err.message : "Token refresh failed"), retryable: false };
    }
  }

  const target = (r.destinations.target ?? {}) as Record<string, unknown>;
  const post = adapter.render(loaded.log, loaded.game, target);
  await db
    .from("publishing_results")
    .update({ rendered_payload: redactObject({ title: post.title, body: post.body, media: post.media.map((m) => m.assetId) }) as NonNullable<Json> })
    .eq("id", resultId);

  const fetchMedia = async (ref: MediaRef): Promise<Blob> => {
    const { data, error } = await db.storage.from("media").download(ref.storagePath);
    if (error || !data) throw new Error("Could not read an attachment from storage");
    return data;
  };

  try {
    return await adapter.publish(post, {
      credentials,
      destination: { id: r.destinations.id, target },
      idempotencyKey: `${r.queue_id}:${r.destination_id}`,
      fetchMedia,
    });
  } catch (err) {
    return { ok: false, code: "unknown", message: redact(err instanceof Error ? err.message : String(err)), retryable: true };
  }
}

/** Write an attempt's outcome to publishing_results (and expire the connection on auth errors). */
export async function recordOutcome(resultId: string, outcome: AttemptOutcome, final: boolean): Promise<void> {
  const db = serviceClient();
  if ("skipped" in outcome) {
    if (outcome.reason === "Job cancelled") {
      await db.from("publishing_results").update({ status: "skipped" }).eq("id", resultId).neq("status", "succeeded");
    }
    return;
  }
  if (outcome.ok) {
    await db
      .from("publishing_results")
      .update({ status: "succeeded", external_id: outcome.externalId, external_url: outcome.externalUrl ?? null, error_code: null, error_message: null })
      .eq("id", resultId);
    return;
  }
  // Retryable failures stay "pending" between attempts so the queue shows them as in flight.
  const status = outcome.retryable && !final ? "pending" : "failed";
  await db
    .from("publishing_results")
    .update({ status, error_code: outcome.code, error_message: redact(outcome.message).slice(0, 1000) })
    .eq("id", resultId);
  if (outcome.code === "auth_expired") {
    const { data } = await db.from("publishing_results").select("destinations(connection_id)").eq("id", resultId).maybeSingle();
    const connectionId = data?.destinations?.connection_id;
    if (connectionId) await db.from("connections").update({ status: "expired", last_error: redact(outcome.message) }).eq("id", connectionId);
  }
}

/** Compute the job status from its results: all succeeded, some, or none. */
export function computeJobStatus(statuses: string[]): JobStatus | null {
  if (statuses.some((s) => s === "pending" || s === "running")) return null;
  const counted = statuses.filter((s) => s !== "skipped");
  if (counted.length === 0) return "cancelled";
  const ok = counted.filter((s) => s === "succeeded").length;
  if (ok === counted.length) return "succeeded";
  return ok > 0 ? "partial" : "failed";
}

const LOG_STATUS: Record<JobStatus, DevLogStatus> = {
  pending: "queued",
  running: "publishing",
  succeeded: "published",
  partial: "partial",
  failed: "failed",
  cancelled: "draft",
};

/** When no result is pending or running, set the job and dev log status (and published_at). */
export async function finalizeJob(queueId: string): Promise<{ status: JobStatus | null; notify: boolean; studioId?: string; devLogId?: string }> {
  const db = serviceClient();
  const { data: job } = await db.from("publishing_queue").select("id, status, studio_id, dev_log_id").eq("id", queueId).maybeSingle();
  if (!job) return { status: null, notify: false };
  const { data: results } = await db.from("publishing_results").select("status").eq("queue_id", queueId);
  const status = computeJobStatus((results ?? []).map((r) => r.status));
  if (!status) return { status: null, notify: false };
  const finalStatus: JobStatus = job.status === "cancelled" ? "cancelled" : status;
  const now = new Date().toISOString();
  await db.from("publishing_queue").update({ status: finalStatus, finished_at: now }).eq("id", queueId);

  // The log reflects its best outcome so far: a later failed retry never hides an earlier success.
  const { data: log } = await db.from("dev_logs").select("status, published_at").eq("id", job.dev_log_id).single();
  const logStatus = LOG_STATUS[finalStatus];
  const keepPublished = log?.status === "published" && finalStatus !== "succeeded";
  await db
    .from("dev_logs")
    .update({
      status: keepPublished ? "published" : logStatus,
      published_at: finalStatus === "succeeded" || finalStatus === "partial" ? (log?.published_at ?? now) : (log?.published_at ?? null),
    })
    .eq("id", job.dev_log_id);
  return { status: finalStatus, notify: finalStatus === "failed" || finalStatus === "partial", studioId: job.studio_id, devLogId: job.dev_log_id };
}
