"use client";
import { useState } from "react";
import { ImageIcon } from "lucide-react";
import type { Game } from "@/core/types";
import { Badge } from "@/components/ui/misc";
import { cn, dexNumber, formatDate } from "@/lib/utils";
import { STATUS_CLASS, STATUS_LABEL } from "./status";

/** 16:9 artwork; falls back to a pixel silhouette. Tapping it opens the art picker. */
export function GameSplash({ game, onChangeArt }: { game: Game; onChangeArt?: () => void }) {
  return (
    <button
      type="button"
      onClick={onChangeArt}
      aria-label={`Change splash art for ${game.title}`}
      className="group relative block aspect-video w-full overflow-hidden rounded-lg bg-dex-screen-dark"
    >
      {game.splashUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL, transformed at the source
        <img src={game.splashUrl} alt={`${game.title} splash art`} className="h-full w-full object-cover" />
      ) : (
        <PixelSilhouette />
      )}
      <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded bg-black/60 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <ImageIcon className="h-3 w-3" /> Change art
      </span>
    </button>
  );
}

function PixelSilhouette() {
  const rows = ["..XXXX..", ".XXXXXX.", "XX.XX.XX", "XXXXXXXX", ".X.XX.X.", "X......X"];
  return (
    <div aria-hidden className="flex h-full w-full items-center justify-center">
      <div className="grid grid-cols-8 gap-1 opacity-40">
        {rows.join("").split("").map((c, i) => (
          <span key={i} className={cn("h-3 w-3", c === "X" ? "bg-dex-screen-dark-ink" : "bg-transparent")} />
        ))}
      </div>
    </div>
  );
}

export function GameIdentity({ game }: { game: Game }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="font-display text-[11px] text-dex-accent">{dexNumber(game.dexNumber)}</span>
        <Badge className={STATUS_CLASS[game.status]}>{STATUS_LABEL[game.status]}</Badge>
      </div>
      <h2 className="font-display text-sm leading-relaxed">{game.title}</h2>
      {game.tagline ? <p className="text-sm opacity-80">{game.tagline}</p> : null}
    </div>
  );
}

export function GameDescription({ text }: { text: string | null }) {
  const [open, setOpen] = useState(false);
  if (!text) return <p className="text-sm italic opacity-60">No description yet.</p>;
  return (
    <button type="button" onClick={() => setOpen((o) => !o)} className="text-left text-sm" aria-expanded={open}>
      <span className={cn(!open && "line-clamp-4")}>{text}</span>
      <span className="mt-1 block text-xs font-semibold underline">{open ? "Show less" : "Show more"}</span>
    </button>
  );
}

export function GameStats({ game }: { game: Game }) {
  const s = game.stats;
  return (
    <dl className="grid grid-cols-3 gap-2 font-mono text-[11px]">
      <div className="rounded bg-black/10 p-2">
        <dt className="opacity-70">LOGS</dt>
        <dd className="text-base font-bold">{s?.logsPublished ?? 0}</dd>
      </div>
      <div className="rounded bg-black/10 p-2">
        <dt className="opacity-70">LAST</dt>
        <dd className="font-bold">{formatDate(s?.lastPublishedAt)}</dd>
      </div>
      <div className="rounded bg-black/10 p-2">
        <dt className="opacity-70">NEXT</dt>
        <dd className="font-bold">{s?.nextScheduledAt ? formatDate(s.nextScheduledAt) : "—"}</dd>
      </div>
    </dl>
  );
}
