"use client";
import type { Game } from "@/core/types";
import { DPad } from "@/components/device/DPad";
import { cn, dexNumber } from "@/lib/utils";

/** DPad plus a carousel of game thumbnails. Ctrl+[ and Ctrl+] also switch. */
export function GameSwitcher({
  games,
  activeId,
  onSelect,
  onPrevLog,
  onNextLog,
}: {
  games: Game[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onPrevLog?: () => void;
  onNextLog?: () => void;
}) {
  const idx = Math.max(0, games.findIndex((g) => g.id === activeId));
  const step = (d: number) => games.length && onSelect(games[(idx + d + games.length) % games.length].id);
  return (
    <div className="flex items-center gap-3">
      <DPad onLeft={() => step(-1)} onRight={() => step(1)} onUp={onPrevLog} onDown={onNextLog} />
      <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-1" aria-label="Games">
        {games.map((g) => (
          <li key={g.id}>
            <button
              type="button"
              onClick={() => onSelect(g.id)}
              aria-label={`${g.title} ${dexNumber(g.dexNumber)}`}
              aria-current={g.id === activeId ? "true" : undefined}
              className={cn(
                "relative h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 border-transparent bg-dex-screen-dark",
                g.id === activeId && "border-dex-accent",
              )}
            >
              {g.splashUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- signed URL thumbnail
                <img src={g.splashUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="font-display text-[8px] text-dex-screen-dark-ink">{dexNumber(g.dexNumber)}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
