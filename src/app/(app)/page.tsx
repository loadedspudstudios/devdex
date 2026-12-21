"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useGames, useUpdateGame } from "@/hooks/useGames";
import { useDevLogs } from "@/hooks/useDevLogs";
import { useMe } from "@/hooks/useMe";
import { useQueueRealtime } from "@/hooks/useQueue";
import { useUi } from "@/stores/ui";
import { onWindowKeyDown, setRootStyle } from "@/lib/platform";
import { DexScreen } from "@/components/device/DexScreen";
import { GameDescription, GameIdentity, GameSplash, GameStats } from "@/components/games/GamePanel";
import { GameSwitcher } from "@/components/games/GameSwitcher";
import { LogComposer } from "@/components/logs/LogComposer";
import { MediaPicker } from "@/components/media/MediaPicker";
import { Button } from "@/components/ui/button";
import { EmptyState, Spinner } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

/** The Dex screen: game on the left display, dev log composer on the right. */
export default function DexPage() {
  const { data: me } = useMe();
  const { data: games, isLoading } = useGames();
  const activeGameId = useUi((s) => s.activeGameId);
  const setActiveGame = useUi((s) => s.setActiveGame);
  const activeLogId = useUi((s) => s.activeLogId);
  const setActiveLog = useUi((s) => s.setActiveLog);
  const composerKey = useUi((s) => s.composerKey);
  const [artOpen, setArtOpen] = useState(false);
  const [folded, setFolded] = useState(true);
  const updateGame = useUpdateGame();
  useQueueRealtime(me?.activeStudio.id);

  const game = useMemo(() => games?.find((g) => g.id === activeGameId) ?? games?.[0], [games, activeGameId]);
  const { data: logs } = useDevLogs({ gameId: game?.id, limit: 50 }, !!game);

  useEffect(() => {
    if (game && game.id !== activeGameId) setActiveGame(game.id);
  }, [game, activeGameId, setActiveGame]);

  // A game's accent colour tints the left display and the switcher.
  useEffect(() => {
    setRootStyle("--dex-accent", game?.accentColor ?? "var(--dex-button-primary)");
  }, [game?.accentColor]);

  const stepGame = useCallback(
    (d: number) => {
      if (!games?.length || !game) return;
      const i = games.findIndex((g) => g.id === game.id);
      setActiveGame(games[(i + d + games.length) % games.length].id);
    },
    [games, game, setActiveGame],
  );
  const stepLog = useCallback(
    (d: number) => {
      if (!logs?.length) return;
      const i = logs.findIndex((l) => l.id === activeLogId);
      const next = i < 0 ? (d > 0 ? 0 : logs.length - 1) : Math.min(Math.max(i + d, 0), logs.length - 1);
      setActiveLog(logs[next].id);
    },
    [logs, activeLogId, setActiveLog],
  );

  useEffect(
    () =>
      onWindowKeyDown((e) => {
        if ((e.ctrlKey || e.metaKey) && (e.key === "[" || e.key === "]")) {
          e.preventDefault();
          stepGame(e.key === "[" ? -1 : 1);
          return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
        if (e.key === "ArrowLeft") stepGame(-1);
        else if (e.key === "ArrowRight") stepGame(1);
        else if (e.key === "ArrowUp") stepLog(-1);
        else if (e.key === "ArrowDown") stepLog(1);
      }),
    [stepGame, stepLog],
  );

  if (isLoading) return <Spinner label="Loading games" />;
  if (!games?.length || !game) {
    return (
      <DexScreen label="Dex" className="p-6">
        <EmptyState title="No games yet. Add your first game." action={<Link href="/games?new=1"><Button>Add a game</Button></Link>} />
      </DexScreen>
    );
  }

  const logIdForGame = logs?.some((l) => l.id === activeLogId) ? activeLogId : activeLogId && !logs ? activeLogId : null;
  const currentLog = logs?.find((l) => l.id === logIdForGame);

  return (
    <div className="grid h-full gap-3 md:grid-cols-[40%_1fr] xl:grid-cols-[minmax(320px,38%)_1fr]">
      <DexScreen label="Game" accent className="flex flex-col">
        <button
          type="button"
          className="flex w-full items-center justify-between px-4 pt-3 text-left md:hidden"
          aria-expanded={!folded}
          onClick={() => setFolded((f) => !f)}
        >
          <span className="font-display text-[10px]">{game.title}</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform", !folded && "rotate-180")} aria-hidden />
        </button>
        <div key={game.id} className={cn("dex-wipe flex flex-col gap-4 p-4", folded && "hidden md:flex")}>
          <GameSplash game={game} onChangeArt={() => setArtOpen(true)} />
          <GameIdentity game={game} />
          <GameDescription text={game.description} />
          <GameStats game={game} />
          <GameSwitcher games={games} activeId={game.id} onSelect={setActiveGame} onPrevLog={() => stepLog(-1)} onNextLog={() => stepLog(1)} />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase">Logs for this game</span>
            {logs?.length ? (
              <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto text-sm">
                {logs.map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => setActiveLog(l.id)}
                      aria-current={l.id === logIdForGame ? "true" : undefined}
                      className={cn("flex w-full justify-between gap-2 rounded px-2 py-1 text-left hover:bg-black/10", l.id === logIdForGame && "bg-black/15 font-semibold")}
                    >
                      <span className="truncate">{l.title || "Untitled draft"}</span>
                      <span className="font-mono text-[10px] uppercase opacity-70">{l.status}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm opacity-70">No logs yet. Write your first one on the right.</p>
            )}
          </div>
        </div>
      </DexScreen>
      <DexScreen label="Dev log" tone="primary">
        <div key={`${game.id}:${composerKey}`} className="dex-wipe">
          {currentLog && currentLog.status !== "draft" ? (
            <p className="mx-4 mt-4 rounded bg-black/10 px-3 py-2 text-xs">
              This log is <strong>{currentLog.status}</strong>. Edits save to it, and you can publish it again to more destinations.
            </p>
          ) : null}
          <LogComposer game={game} logId={logIdForGame} />
        </div>
      </DexScreen>
      <MediaPicker
        open={artOpen}
        onOpenChange={setArtOpen}
        title={`Splash art for ${game.title}`}
        onPick={(a) =>
          updateGame.mutate(
            { id: game.id, splashAssetId: a.id },
            { onSuccess: () => toast.success("Splash art updated"), onError: (e) => toast.error(e.message) },
          )
        }
      />
    </div>
  );
}
