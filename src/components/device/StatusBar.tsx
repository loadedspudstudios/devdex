"use client";
import { useIsFetching } from "@tanstack/react-query";
import { useMe } from "@/hooks/useMe";
import { useQueue } from "@/hooks/useQueue";
import { useConnections } from "@/hooks/useConnections";
import { LedIndicator, type LedState } from "./LedIndicator";

function connectionLed(status: string): LedState {
  return status === "active" ? "ok" : status === "expired" ? "warn" : "error";
}

/** Bottom strip: active studio, queue count, connection health LEDs, sync state. */
export function StatusBar() {
  const { data: me } = useMe();
  const { data: queue } = useQueue();
  const { data: connections } = useConnections();
  const fetching = useIsFetching();
  const pending = (queue ?? []).filter((j) => j.status === "pending" || j.status === "running").length;
  return (
    <footer
      aria-label="Status"
      className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg bg-dex-bezel px-4 py-2 font-mono text-[11px] text-white/90"
    >
      <span className="truncate">STUDIO: {me?.activeStudio.name ?? "…"}</span>
      <span>QUEUE: {pending}</span>
      <span className="flex items-center gap-1.5">
        LINKS:
        {(connections ?? []).length === 0 ? (
          <span className="opacity-60">none</span>
        ) : (
          (connections ?? []).map((c) => (
            <LedIndicator key={c.id} state={connectionLed(c.status)} size="sm" label={c.displayName} />
          ))
        )}
      </span>
      <span className="ml-auto flex items-center gap-1.5">
        <LedIndicator state={fetching ? "busy" : "ok"} size="sm" label="Sync" />
        {fetching ? "SYNCING" : "SYNCED"}
      </span>
    </footer>
  );
}
