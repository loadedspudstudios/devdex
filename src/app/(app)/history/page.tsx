"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, ExternalLink, PenLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DEV_LOG_STATUSES, PLATFORM_KEYS, type DevLog } from "@/core/types";
import type { DevLogListQuery } from "@/core/schemas";
import { toHtml } from "@/core/content";
import { useDeleteDevLog, useDevLogs, useDuplicateDevLog } from "@/hooks/useDevLogs";
import { useGames } from "@/hooks/useGames";
import { useUi } from "@/stores/ui";
import { openExternal } from "@/lib/platform";
import { formatDateTime } from "@/lib/utils";
import { DexScreen, ScreenHeader } from "@/components/device/DexScreen";
import { PLATFORM_NAME } from "@/components/logs/platformIcons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge, EmptyState, Spinner } from "@/components/ui/misc";

function LogDetail({ log, onClose }: { log: DevLog | null; onClose: () => void }) {
  const router = useRouter();
  const setActiveGame = useUi((s) => s.setActiveGame);
  const setActiveLog = useUi((s) => s.setActiveLog);
  const duplicate = useDuplicateDevLog();
  const del = useDeleteDevLog();
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!log) return null;
  const edit = (id: string) => {
    setActiveGame(log.gameId);
    setActiveLog(id);
    router.push("/");
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent side="right" title={log.title || "Untitled draft"} description={`${log.status} · ${formatDateTime(log.publishedAt ?? log.updatedAt)}`}>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => edit(log.id)}><PenLine className="h-4 w-4" /> Open in Dex</Button>
          <Button
            size="sm"
            variant="dark"
            onClick={() => duplicate.mutate(log.id, { onSuccess: (copy) => { toast.success("Duplicated as a new draft"); edit(copy.id); }, onError: (e) => toast.error(e.message) })}
          >
            <Copy className="h-4 w-4" /> Duplicate
          </Button>
          {confirmDelete ? (
            <Button size="sm" variant="danger" onClick={() => del.mutate(log.id, { onSuccess: () => { toast.success("Deleted"); onClose(); }, onError: (e) => toast.error(e.message) })}>
              Confirm delete
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> Delete</Button>
          )}
        </div>
        {log.links?.length ? (
          <ul className="flex flex-col gap-1">
            {log.links.map((l) => (
              <li key={l.url}>
                <Button size="sm" variant="ghost" onClick={() => void openExternal(l.url)}>
                  <ExternalLink className="h-4 w-4" /> {PLATFORM_NAME[l.platformKey]}: {l.label}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {/* Rendered by our sanitising renderer (escapes text, allows only http(s)/mailto links). */}
        <div className="dex-prose rounded bg-white/40 p-3 text-sm" dangerouslySetInnerHTML={{ __html: toHtml(log.bodyJson) }} />
        {log.attachments.length ? (
          <ul className="grid grid-cols-3 gap-2">
            {log.attachments.map((a) => (
              <li key={a.assetId} className="aspect-square overflow-hidden rounded bg-dex-screen-dark">
                {a.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed URL
                  <img src={a.url} alt={a.altText ?? ""} className="h-full w-full object-cover" />
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function History() {
  const params = useSearchParams();
  const router = useRouter();
  const filters: Partial<DevLogListQuery> = {
    gameId: params.get("game") ?? undefined,
    status: (params.get("status") as DevLogListQuery["status"]) ?? undefined,
    platform: (params.get("platform") as DevLogListQuery["platform"]) ?? undefined,
    q: params.get("q") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  };
  const [q, setQ] = useState(filters.q ?? "");
  const { data: games } = useGames({ includeArchived: true });
  const { data: logs, isLoading } = useDevLogs(filters);
  const open = logs?.find((l) => l.id === params.get("id")) ?? null;
  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/history?${next}`);
  };
  const gameTitle = (id: string) => games?.find((g) => g.id === id)?.title ?? "";

  return (
    <DexScreen label="Dev Log History">
      <ScreenHeader title="Dev Log History" />
      <form
        className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-6"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          set("q", q.trim() || null);
        }}
      >
        <div className="lg:col-span-2">
          <Label htmlFor="h-q">Search</Label>
          <Input id="h-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Words in the title or body" />
        </div>
        <div>
          <Label htmlFor="h-game">Game</Label>
          <Select id="h-game" value={filters.gameId ?? ""} onChange={(e) => set("game", e.target.value || null)}>
            <option value="">All games</option>
            {games?.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="h-status">Status</Label>
          <Select id="h-status" value={filters.status ?? ""} onChange={(e) => set("status", e.target.value || null)}>
            <option value="">Any status</option>
            {DEV_LOG_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="h-platform">Platform</Label>
          <Select id="h-platform" value={filters.platform ?? ""} onChange={(e) => set("platform", e.target.value || null)}>
            <option value="">Any platform</option>
            {PLATFORM_KEYS.map((p) => <option key={p} value={p}>{PLATFORM_NAME[p]}</option>)}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="h-from">From</Label>
            <Input id="h-from" type="date" value={filters.from ?? ""} onChange={(e) => set("from", e.target.value || null)} />
          </div>
          <div>
            <Label htmlFor="h-to">To</Label>
            <Input id="h-to" type="date" value={filters.to ?? ""} onChange={(e) => set("to", e.target.value || null)} />
          </div>
        </div>
        <button type="submit" className="sr-only">Search</button>
      </form>
      <div className="p-4">
        {isLoading ? (
          <Spinner />
        ) : !logs?.length ? (
          <EmptyState title={Object.values(filters).some(Boolean) ? "No logs match these filters." : "No dev logs yet. Write your first one on the Dex screen."} />
        ) : (
          <ol className="relative flex flex-col gap-3 border-l-2 border-border pl-4" aria-label="Dev log timeline">
            {logs.map((l) => (
              <li key={l.id} className="relative">
                <span aria-hidden className="absolute top-2 -left-[23px] h-3 w-3 rounded-full bg-dex-accent" />
                <button type="button" onClick={() => set("id", l.id)} className="w-full rounded-lg bg-white/40 p-3 text-left hover:bg-white/60">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{l.title || "Untitled draft"}</span>
                    {l.versionTag ? <span className="font-mono text-[11px]">{l.versionTag}</span> : null}
                    <Badge>{l.status}</Badge>
                  </div>
                  <div className="mt-1 text-xs opacity-70">{gameTitle(l.gameId)} · {formatDateTime(l.publishedAt ?? l.updatedAt)}</div>
                  <p className="mt-1 line-clamp-2 text-sm">{l.bodyText}</p>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      <LogDetail log={open} onClose={() => set("id", null)} />
    </DexScreen>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <History />
    </Suspense>
  );
}
