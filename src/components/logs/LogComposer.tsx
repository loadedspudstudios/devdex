"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FilePlus2 } from "lucide-react";
import { toast } from "sonner";
import type { DevLog, Game, QueueJob } from "@/core/types";
import { useDraft } from "@/hooks/useDraft";
import { useDevLog } from "@/hooks/useDevLogs";
import { Spinner } from "@/components/ui/misc";
import { usePreview } from "@/hooks/usePreview";
import { usePublish, useQueue } from "@/hooks/useQueue";
import { useDestinations } from "@/hooks/useConnections";
import { usePlatforms } from "@/hooks/usePlatforms";
import { useUi } from "@/stores/ui";
import { onWindowKeyDown } from "@/lib/platform";
import { DevLogEditor } from "@/components/editor/DevLogEditor";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { LedIndicator, type LedState } from "@/components/device/LedIndicator";
import { AttachmentTray } from "./AttachmentTray";
import { PlatformSelector } from "./PlatformSelector";
import { PlatformPreview } from "./PlatformPreview";
import { PublishButton, QueueButton } from "./PublishControls";
import { TemplateMenu } from "./TemplateMenu";

function resultLed(status: string): LedState {
  return status === "succeeded" ? "ok" : status === "failed" ? "error" : status === "skipped" ? "idle" : "busy";
}

function jobLed(job: QueueJob | undefined): LedState {
  if (!job) return "idle";
  if (job.status === "succeeded") return "ok";
  if (job.status === "failed") return "error";
  if (job.status === "partial") return "warn";
  if (job.status === "running" || (job.status === "pending" && job.triggeredAt)) return "busy";
  return "idle";
}

/** Right panel of the Dex screen. Waits for the selected log, then mounts one composer per log. */
export function LogComposer({ game, logId }: { game: Game; logId: string | null }) {
  const { data: log, isError } = useDevLog(logId);
  if (logId && !log && !isError) return <Spinner label="Loading log" />;
  return <Composer game={game} initialLog={log ?? null} />;
}

function Composer({ game, initialLog }: { game: Game; initialLog: DevLog | null }) {
  const setActiveLog = useUi((s) => s.setActiveLog);
  const adoptCreatedLog = useUi((s) => s.adoptCreatedLog);
  const selected = useUi((s) => s.selectedDestinationIds);
  const setSelected = useUi((s) => s.setSelectedDestinations);
  const [pickerOpen, setPickerOpen] = useState(false);
  const onCreated = useCallback((id: string) => adoptCreatedLog(id), [adoptCreatedLog]);
  const { draft, change, saveNow, dirty, logId, saving, saveError } = useDraft(game.id, initialLog, onCreated);
  const docKey = initialLog?.id ?? "new";
  const { data: destinations } = useDestinations();
  const { data: platforms } = usePlatforms();
  const { data: queue } = useQueue();
  const publish = usePublish();

  const validSelected = useMemo(
    () => selected.filter((id) => destinations?.some((d) => d.id === id && d.enabled)),
    [selected, destinations],
  );
  const preview = usePreview({
    devLogId: logId ?? undefined,
    gameId: game.id,
    title: draft.title,
    bodyJson: draft.body,
    versionTag: draft.versionTag || null,
    attachmentCount: draft.attachments.length,
    destinationIds: validSelected,
  });
  const maxImages = useMemo(() => {
    const keys = new Set(destinations?.filter((d) => validSelected.includes(d.id)).map((d) => d.platformKey));
    const limits = (platforms ?? []).filter((p) => keys.has(p.key) && p.maxImages !== null).map((p) => p.maxImages!);
    return limits.length ? Math.min(...limits) : null;
  }, [destinations, platforms, validSelected]);

  const latestJob = queue?.find((j) => j.devLogId === logId);
  const leds = Object.fromEntries((latestJob?.results ?? []).map((r) => [r.destinationId, resultLed(r.status)]));
  const blocked = !draft.title.trim() || validSelected.length === 0 || (preview.data ?? []).some((p) => p.issues.some((i) => i.level === "error"));

  const submit = useCallback(
    async (publishNow: boolean, scheduledFor: string | null = null) => {
      if (!draft.title.trim()) return toast.error("Add a title before queueing");
      if (validSelected.length === 0) return toast.error("Select at least one destination");
      try {
        const id = await saveNow();
        if (!id) return;
        const res = await publish.mutateAsync({ devLogId: id, destinationIds: validSelected, scheduledFor, publishNow });
        if (res.duplicate) toast.info("That was already queued a moment ago");
        else if (scheduledFor) toast.success(`Scheduled for ${new Date(scheduledFor).toLocaleString()}`);
        else toast.success(publishNow ? "Publishing…" : "Added to the queue");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not queue the post");
      }
    },
    [draft.title, validSelected, saveNow, publish],
  );

  useEffect(
    () =>
      onWindowKeyDown((e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        if (e.key === "s") {
          e.preventDefault();
          void saveNow().then(() => toast.success("Draft saved"));
        } else if (e.key === "Enter" && e.shiftKey) {
          e.preventDefault();
          void submit(true);
        } else if (e.key === "Enter") {
          e.preventDefault();
          void submit(false);
        }
      }),
    [saveNow, submit],
  );

  const saveState: LedState = saveError ? "error" : saving ? "busy" : dirty ? "warn" : "ok";
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-mono text-[11px]">
          <LedIndicator state={saveState} size="sm" label="Draft" />
          {saveError ? "SAVE FAILED" : saving ? "SAVING" : dirty ? "UNSAVED" : logId ? "SAVED" : "NEW DRAFT"}
        </span>
        <div className="flex gap-2">
          <TemplateMenu game={game} version={draft.versionTag} onApply={(t) => change(t)} />
          <Button size="sm" variant="ghost" onClick={() => setActiveLog(null)}>
            <FilePlus2 className="h-4 w-4" /> New log
          </Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <div>
          <Label htmlFor="log-title">Title</Label>
          <Input id="log-title" maxLength={120} value={draft.title} placeholder="Patch notes, devlog #12…" onChange={(e) => change({ title: e.target.value })} />
          <p className="mt-1 text-right font-mono text-[10px] opacity-70">{draft.title.length}/120</p>
        </div>
        <div>
          <Label htmlFor="log-version">Version</Label>
          <Input id="log-version" maxLength={40} value={draft.versionTag} placeholder="v0.4.2" className="font-mono" onChange={(e) => change({ versionTag: e.target.value })} />
        </div>
      </div>
      <DevLogEditor value={draft.body} docKey={docKey} onChange={(body) => change({ body })} onImage={() => setPickerOpen(true)} />
      <AttachmentTray value={draft.attachments} onChange={(attachments) => change({ attachments })} maxImages={maxImages} pickerOpen={pickerOpen} setPickerOpen={setPickerOpen} />
      <PlatformSelector selected={validSelected} onChange={setSelected} leds={leds} />
      <PlatformPreview items={preview.data} loading={preview.isFetching} />
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border pt-4">
        <QueueButton disabled={blocked} busy={publish.isPending} onQueue={(at) => void submit(false, at)} />
        <PublishButton disabled={blocked} busy={publish.isPending} state={jobLed(latestJob)} onPublish={() => void submit(true)} />
      </div>
    </div>
  );
}
