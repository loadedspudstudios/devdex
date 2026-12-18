import "server-only";
import type { StudioSettings } from "@/core/types";
import { escapeHtml } from "@/core/content";
import { serviceClient } from "./db/service";
import { redact } from "./redact";

/**
 * E-mail the studio when a publish fails or partly fails. Sends through Resend when
 * RESEND_API_KEY is set; otherwise it logs and returns false.
 */
export async function notifyPublishProblem(studioId: string, devLogId: string, status: string): Promise<boolean> {
  const db = serviceClient();
  const { data: studio } = await db.from("studios").select("name, settings").eq("id", studioId).single();
  const settings = (studio?.settings ?? {}) as StudioSettings;
  if (!settings.notifyOnFailure || !settings.notificationEmail) return false;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFY_FROM_EMAIL ?? "DevDex <notifications@devdex.app>";
  const { data: log } = await db.from("dev_logs").select("title").eq("id", devLogId).single();
  const { data: failures } = await db
    .from("publishing_results")
    .select("error_message, destinations(label), publishing_queue!inner(dev_log_id)")
    .eq("publishing_queue.dev_log_id", devLogId)
    .eq("status", "failed");
  const lines = (failures ?? []).map((f) => `${f.destinations?.label ?? "Destination"}: ${redact(f.error_message ?? "failed")}`);
  const subject = `DevDex: "${log?.title ?? "Dev log"}" ${status === "partial" ? "partly failed" : "failed"} to publish`;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const html = `<p>${escapeHtml(subject)}.</p><ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>${
    appUrl ? `<p><a href="${escapeHtml(appUrl)}/queue">Open the queue to retry</a></p>` : ""
  }`;
  if (!apiKey) {
    console.info("[notify] RESEND_API_KEY not set; skipped failure e-mail for", devLogId);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `publish-fail-${devLogId}-${status}-${new Date().toISOString().slice(0, 13)}` },
    body: JSON.stringify({ from, to: [settings.notificationEmail], subject, html }),
  });
  return res.ok;
}
