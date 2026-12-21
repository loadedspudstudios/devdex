"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DevLog, DevLogAttachment, TiptapDoc } from "@/core/types";
import { emptyDoc, toPlainText } from "@/core/content";
import { storageGet, storageSet } from "@/lib/platform";
import { useCreateDevLog, useUpdateDevLog } from "./useDevLogs";

export interface DraftState {
  title: string;
  versionTag: string;
  body: TiptapDoc;
  attachments: DevLogAttachment[];
}

const AUTOSAVE_MS = 2000;
const backupKey = (gameId: string, logId: string | null) => `devdex-draft:${gameId}:${logId ?? "new"}`;

function hasContent(d: DraftState): boolean {
  return d.title.trim().length > 0 || toPlainText(d.body).trim().length > 0 || d.attachments.length > 0;
}

/** Initial state: the saved log, or a newer unsaved local backup if one exists. */
function initialDraft(gameId: string, log: DevLog | null): { draft: DraftState; restored: boolean } {
  const base: DraftState = log
    ? { title: log.title, versionTag: log.versionTag ?? "", body: log.bodyJson, attachments: log.attachments }
    : { title: "", versionTag: "", body: emptyDoc(), attachments: [] };
  const raw = storageGet(backupKey(gameId, log?.id ?? null));
  if (!raw) return { draft: base, restored: false };
  try {
    const backup = JSON.parse(raw) as DraftState & { savedAt: string };
    if (log && Date.parse(backup.savedAt) <= Date.parse(log.updatedAt)) return { draft: base, restored: false };
    return { draft: { ...base, ...backup, attachments: backup.attachments ?? base.attachments }, restored: true };
  } catch {
    return { draft: base, restored: false };
  }
}

/**
 * Editor state for one dev log, mounted once per log. Autosaves 2 s after typing stops, keeps a
 * local backup of unsaved edits so closing the tab loses nothing, and creates the log on first save.
 */
export function useDraft(gameId: string, initialLog: DevLog | null, onCreated: (id: string) => void) {
  const create = useCreateDevLog();
  const update = useUpdateDevLog();
  const [init] = useState(() => initialDraft(gameId, initialLog));
  const [draft, setDraft] = useState<DraftState>(init.draft);
  const [dirty, setDirty] = useState(init.restored);
  const [logId, setLogId] = useState<string | null>(initialLog?.id ?? null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<string | null> | null>(null);
  const latest = useRef(init.draft);
  const idRef = useRef(logId);

  useEffect(() => {
    idRef.current = logId;
  }, [logId]);

  const save = useCallback(async (): Promise<string | null> => {
    if (saving.current) await saving.current;
    const d = latest.current;
    const payload = { title: d.title, versionTag: d.versionTag || null, bodyJson: d.body, attachmentIds: d.attachments.map((a) => a.assetId) };
    const run = (async () => {
      const id = idRef.current;
      if (!id) {
        if (!hasContent(d)) return null;
        const created = await create.mutateAsync({ gameId, ...payload });
        storageSet(backupKey(gameId, null), null);
        idRef.current = created.id;
        setLogId(created.id);
        onCreated(created.id);
        return created.id;
      }
      await update.mutateAsync({ id, ...payload });
      storageSet(backupKey(gameId, id), null);
      return id;
    })();
    saving.current = run;
    try {
      const id = await run;
      if (latest.current === d) setDirty(false);
      return id;
    } finally {
      saving.current = null;
    }
  }, [gameId, create, update, onCreated]);

  const change = useCallback(
    (patch: Partial<DraftState>) => {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setDraft(next);
      setDirty(true);
      storageSet(backupKey(gameId, idRef.current), JSON.stringify({ ...next, savedAt: new Date().toISOString() }));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void save().catch(() => {}), AUTOSAVE_MS);
    },
    [gameId, save],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const saveNow = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    return save();
  }, [save]);

  return {
    draft,
    change,
    saveNow,
    dirty,
    logId,
    saving: create.isPending || update.isPending,
    saveError: create.error ?? update.error,
  };
}
