"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Connection } from "@/core/types";
import { useCreateDestination, useDeleteDestination, useUpdateDestination } from "@/hooks/useConnections";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/misc";

/** Destinations inside one connection: Reddit needs a subreddit (and optional flair) per destination. */
export function DestinationList({ connection }: { connection: Connection }) {
  const create = useCreateDestination();
  const update = useUpdateDestination();
  const del = useDeleteDestination();
  const [label, setLabel] = useState("");
  const [subreddit, setSubreddit] = useState("");
  const [flair, setFlair] = useState("");
  const isReddit = connection.platformKey === "reddit";
  const canAdd = isReddit || connection.platformKey === "webhook" || connection.platformKey === "discord";
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1">
        {connection.destinations.map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-2 rounded bg-black/10 px-2 py-1 text-sm">
            <span className="truncate">
              {d.label}
              {isReddit && typeof d.target.subreddit === "string" ? <span className="ml-1 font-mono text-[11px] opacity-70">r/{d.target.subreddit}</span> : null}
            </span>
            <span className="flex items-center gap-2">
              <Switch checked={d.enabled} label={`${d.enabled ? "Disable" : "Enable"} ${d.label}`} onCheckedChange={(enabled) => update.mutate({ id: d.id, enabled })} />
              <Button size="icon" variant="ghost" aria-label={`Remove ${d.label}`} onClick={() => del.mutate(d.id, { onError: (e) => toast.error(e.message) })}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </span>
          </li>
        ))}
      </ul>
      {canAdd && (isReddit || connection.destinations.length === 0) ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const target = isReddit ? { subreddit, ...(flair ? { flairText: flair } : {}) } : {};
            create.mutate(
              { connectionId: connection.id, label: label || (isReddit ? `r/${subreddit.replace(/^r\//, "")}` : connection.displayName), target },
              { onSuccess: () => { setLabel(""); setSubreddit(""); setFlair(""); toast.success("Destination added"); }, onError: (err) => toast.error(err.message) },
            );
          }}
        >
          {isReddit ? (
            <>
              <div className="min-w-32 flex-1">
                <Label htmlFor={`sr-${connection.id}`}>Subreddit</Label>
                <Input id={`sr-${connection.id}`} required value={subreddit} onChange={(e) => setSubreddit(e.target.value)} placeholder="r/IndieDev" />
              </div>
              <div className="min-w-24 flex-1">
                <Label htmlFor={`fl-${connection.id}`}>Flair (optional)</Label>
                <Input id={`fl-${connection.id}`} value={flair} onChange={(e) => setFlair(e.target.value)} />
              </div>
            </>
          ) : null}
          <div className="min-w-32 flex-1">
            <Label htmlFor={`dl-${connection.id}`}>Label</Label>
            <Input id={`dl-${connection.id}`} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Shown on the platform buttons" />
          </div>
          <Button type="submit" size="sm" disabled={create.isPending}><Plus className="h-4 w-4" /> Add</Button>
        </form>
      ) : null}
    </div>
  );
}
