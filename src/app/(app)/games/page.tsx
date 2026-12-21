"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Game } from "@/core/types";
import { useGames, useReorderGames, useUpdateGame } from "@/hooks/useGames";
import { useUi } from "@/stores/ui";
import { DexScreen, ScreenHeader } from "@/components/device/DexScreen";
import { GameForm } from "@/components/games/GameForm";
import { STATUS_CLASS, STATUS_LABEL } from "@/components/games/status";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Spinner, Switch } from "@/components/ui/misc";
import { cn, dexNumber } from "@/lib/utils";

function GameCard({ game, first, last, onEdit, onMove, onArchive, onOpen }: {
  game: Game; first: boolean; last: boolean; onEdit: () => void; onMove: (d: -1 | 1) => void; onArchive: () => void; onOpen: () => void;
}) {
  return (
    <li className={cn("flex flex-col overflow-hidden rounded-lg border-2 border-border bg-white/40", game.archivedAt && "opacity-60")} style={game.accentColor ? { borderColor: game.accentColor } : undefined}>
      <button type="button" onClick={onOpen} className="block aspect-video w-full bg-dex-screen-dark" aria-label={`Open ${game.title} on the Dex`}>
        {game.splashUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL
          <img src={game.splashUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="font-display text-xs text-dex-screen-dark-ink">{dexNumber(game.dexNumber)}</span>
        )}
      </button>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-[10px]">{dexNumber(game.dexNumber)}</span>
          <Badge className={STATUS_CLASS[game.status]}>{STATUS_LABEL[game.status]}</Badge>
        </div>
        <h2 className="font-semibold">{game.title}</h2>
        {game.tagline ? <p className="line-clamp-2 text-sm opacity-80">{game.tagline}</p> : null}
        <div className="mt-auto flex gap-1 pt-2">
          <Button size="icon" variant="ghost" aria-label={`Move ${game.title} earlier`} disabled={first} onClick={() => onMove(-1)}><ArrowUp className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" aria-label={`Move ${game.title} later`} disabled={last} onClick={() => onMove(1)}><ArrowDown className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" aria-label={`Edit ${game.title}`} onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" aria-label={game.archivedAt ? `Restore ${game.title}` : `Archive ${game.title}`} onClick={onArchive}>
            {game.archivedAt ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </li>
  );
}

function GameLibrary() {
  const params = useSearchParams();
  const router = useRouter();
  const [showArchived, setShowArchived] = useState(false);
  const { data: games, isLoading } = useGames({ includeArchived: showArchived });
  const reorder = useReorderGames();
  const update = useUpdateGame();
  const setActiveGame = useUi((s) => s.setActiveGame);
  const editId = params.get("id");
  const editing = games?.find((g) => g.id === editId) ?? null;
  const formOpen = params.get("new") === "1" || !!editing;

  const openForm = (id?: string) => router.replace(id ? `/games?id=${id}` : "/games?new=1");
  const closeForm = (o: boolean) => {
    if (!o) router.replace("/games");
  };
  const move = (i: number, d: -1 | 1) => {
    if (!games) return;
    const ids = games.map((g) => g.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    reorder.mutate(ids, { onError: (e) => toast.error(e.message) });
  };

  return (
    <DexScreen label="Game Library">
      <ScreenHeader title="Game Library">
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={showArchived} onCheckedChange={setShowArchived} label="Show archived" /> Show archived
        </label>
        <Button size="sm" onClick={() => openForm()}><Plus className="h-4 w-4" /> Add game</Button>
      </ScreenHeader>
      <div className="p-4">
        {isLoading ? (
          <Spinner />
        ) : !games?.length ? (
          <EmptyState title="No games yet. Add your first game" action={<Button onClick={() => openForm()}>Add a game</Button>} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {games.map((g, i) => (
              <GameCard
                key={g.id}
                game={g}
                first={i === 0}
                last={i === games.length - 1}
                onEdit={() => openForm(g.id)}
                onMove={(d) => move(i, d)}
                onOpen={() => {
                  setActiveGame(g.id);
                  router.push("/");
                }}
                onArchive={() =>
                  update.mutate(
                    { id: g.id, archived: !g.archivedAt },
                    { onSuccess: () => toast.success(g.archivedAt ? "Restored" : "Archived"), onError: (e) => toast.error(e.message) },
                  )
                }
              />
            ))}
          </ul>
        )}
      </div>
      {formOpen ? <GameForm key={editing?.id ?? "new"} open onOpenChange={closeForm} game={editing} /> : null}
    </DexScreen>
  );
}

export default function GamesPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <GameLibrary />
    </Suspense>
  );
}
