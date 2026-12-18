"use client";
import { useState } from "react";
import { ExternalLink, Play, PlayCircle, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { JobStatus, QueueJob, ResultStatus } from "@/core/types";
import { useMe } from "@/hooks/useMe";
import { usePublishAll, useQueue, useQueueAction, useQueueRealtime } from "@/hooks/useQueue";
import { openExternal } from "@/lib/platform";
import { formatDateTime } from "@/lib/utils";
import { DexScreen, ScreenHeader } from "@/components/device/DexScreen";
import { LedIndicator, type LedState } from "@/components/device/LedIndicator";
import { PLATFORM_ICON } from "@/components/logs/platformIcons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, Spinner } from "@/components/ui/misc";

const JOB_LED: Record<JobStatus, LedState> = { pending: "idle", running: "busy", succeeded: "ok", partial: "warn", failed: "error", cancelled: "idle" };
const RESULT_LED: Record<ResultStatus, LedState> = { pending: "busy", running: "busy", succeeded: "ok", failed: "error", skipped: "idle" };

function ResultChips({ job }: { job: QueueJob }) {
  return (
    <ul className="flex flex-wrap gap-1">
      {job.results.map((r) => {
        const Icon = PLATFORM_ICON[r.platformKey];
        const led = r.status === "pending" && !job.triggeredAt ? "idle" : RESULT_LED[r.status];
        return (
          <li key={r.id} className="flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 text-[11px]" title={r.errorMessage ?? r.status}>
            <LedIndicator state={led} size="sm" label={`${r.destinationLabel} ${r.status}`} />
            <Icon className="h-3 w-3" aria-hidden />
            {r.destinationLabel}
          </li>
        );
      })}
    </ul>
  );
}

function JobDrawer({ job, onClose }: { job: QueueJob | null; onClose: () => void }) {
  return (
    <Dialog open={!!job} onOpenChange={(o) => !o && onClose()}>
      {job ? (
        <DialogContent side="right" title={job.devLogTitle} description={`${job.gameTitle} · created ${formatDateTime(job.createdAt)}`}>
          <ul className="flex flex-col gap-3">
            {job.results.map((r) => (
              <li key={r.id} className="rounded-lg bg-black/10 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold">
                    <LedIndicator state={RESULT_LED[r.status]} label={r.status} /> {r.destinationLabel}
                  </span>
                  <span className="font-mono text-[11px] uppercase">{r.status}</span>
                </div>
                <p className="mt-1 font-mono text-[11px] opacity-70">Attempts: {r.attempts}{r.lastAttemptAt ? ` · last ${formatDateTime(r.lastAttemptAt)}` : ""}</p>
                {r.errorMessage ? (
                  <p role="alert" className="mt-2 rounded bg-dex-led-error/20 p-2 text-xs">
                    <strong>{r.errorCode}</strong>: {r.errorMessage}
                  </p>
                ) : null}
                {r.externalUrl ? (
                  <Button size="sm" variant="ghost" className="mt-2" onClick={() => void openExternal(r.externalUrl!)}>
                    <ExternalLink className="h-4 w-4" /> Open post
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

export default function QueuePage() {
  const { data: me } = useMe();
  const { data: jobs, isLoading } = useQueue();
  const action = useQueueAction();
  const publishAll = usePublishAll();
  const [openJob, setOpenJob] = useState<string | null>(null);
  useQueueRealtime(me?.activeStudio.id);

  const run = (id: string, act: "publish" | "retry" | "cancel") =>
    action.mutate(
      { id, action: act },
      { onSuccess: () => toast.success(act === "cancel" ? "Cancelled" : act === "retry" ? "Retrying failed destinations" : "Publishing…"), onError: (e) => toast.error(e.message) },
    );
  const pendingCount = (jobs ?? []).filter((j) => j.status === "pending" && !j.triggeredAt && !j.scheduledFor).length;

  return (
    <DexScreen label="Publishing Queue">
      <ScreenHeader title="Publishing Queue">
        <Button
          size="sm"
          disabled={pendingCount === 0 || publishAll.isPending}
          onClick={() => publishAll.mutate(undefined, { onSuccess: (r) => toast.success(`Publishing ${r.triggered} job(s)`), onError: (e) => toast.error(e.message) })}
        >
          <PlayCircle className="h-4 w-4" /> Publish all pending ({pendingCount})
        </Button>
      </ScreenHeader>
      <div className="p-4">
        {isLoading ? (
          <Spinner />
        ) : !jobs?.length ? (
          <EmptyState title="The queue is empty. Write a dev log on the Dex screen and add it to the queue." />
        ) : (
          <table className="w-full text-sm">
            <caption className="sr-only">Publishing jobs</caption>
            <thead className="text-left text-[11px] uppercase opacity-70">
              <tr>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 pr-2">Dev log</th>
                <th className="hidden py-2 pr-2 md:table-cell">Destinations</th>
                <th className="hidden py-2 pr-2 lg:table-cell">When</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => {
                const hasFailed = j.results.some((r) => r.status === "failed");
                const hasPending = j.results.some((r) => r.status === "pending");
                const waiting = j.status === "pending" && !j.triggeredAt;
                return (
                  <tr key={j.id} className="border-t border-border align-top">
                    <td className="py-2 pr-2">
                      <span className="flex items-center gap-2 font-mono text-[11px] uppercase">
                        <LedIndicator state={waiting ? "idle" : JOB_LED[j.status]} label="Job" /> {waiting && j.scheduledFor ? "scheduled" : j.status}
                      </span>
                    </td>
                    <td className="py-2 pr-2">
                      <button type="button" className="text-left font-semibold underline-offset-2 hover:underline" onClick={() => setOpenJob(j.id)}>
                        {j.devLogTitle}
                      </button>
                      <div className="text-xs opacity-70">{j.gameTitle}</div>
                      <div className="mt-1 md:hidden"><ResultChips job={j} /></div>
                    </td>
                    <td className="hidden py-2 pr-2 md:table-cell"><ResultChips job={j} /></td>
                    <td className="hidden py-2 pr-2 font-mono text-[11px] lg:table-cell">
                      {j.scheduledFor ? `⏰ ${formatDateTime(j.scheduledFor)}` : formatDateTime(j.finishedAt ?? j.createdAt)}
                    </td>
                    <td className="py-2">
                      <div className="flex justify-end gap-1">
                        {waiting ? <Button size="icon" variant="ghost" aria-label="Publish now" onClick={() => run(j.id, "publish")}><Play className="h-4 w-4" /></Button> : null}
                        {hasFailed && !hasPending ? <Button size="icon" variant="ghost" aria-label="Retry failed" onClick={() => run(j.id, "retry")}><RotateCcw className="h-4 w-4" /></Button> : null}
                        {hasPending && j.status !== "cancelled" ? <Button size="icon" variant="ghost" aria-label="Cancel" onClick={() => run(j.id, "cancel")}><XCircle className="h-4 w-4" /></Button> : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <JobDrawer job={jobs?.find((j) => j.id === openJob) ?? null} onClose={() => setOpenJob(null)} />
    </DexScreen>
  );
}
