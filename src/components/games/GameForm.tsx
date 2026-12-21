"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { gameCreateSchema, type GameCreateInput } from "@/core/schemas";
import { GAME_STATUSES, type Game, type MediaAsset } from "@/core/types";
import { useCreateGame, useUpdateGame } from "@/hooks/useGames";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { MediaPicker } from "@/components/media/MediaPicker";
import { STATUS_LABEL } from "./status";

/** Create / edit sheet for a game, validated with the same Zod schema as the API. */
export function GameForm({ open, onOpenChange, game }: { open: boolean; onOpenChange: (o: boolean) => void; game?: Game | null }) {
  const create = useCreateGame();
  const update = useUpdateGame();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [splash, setSplash] = useState<{ id: string; url: string | null } | null>(
    game?.splashAssetId ? { id: game.splashAssetId, url: game.splashUrl } : null,
  );
  // The parent mounts a fresh form per game (key), so defaults come straight from props.
  const form = useForm<GameCreateInput>({
    resolver: zodResolver(gameCreateSchema),
    defaultValues: {
      title: game?.title ?? "",
      tagline: game?.tagline ?? "",
      description: game?.description ?? "",
      status: game?.status ?? "prototype",
      accentColor: game?.accentColor ?? "#1E88E5",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const input = { ...values, splashAssetId: splash?.id ?? null, tagline: values.tagline || null, description: values.description || null };
    try {
      if (game) await update.mutateAsync({ id: game.id, ...input });
      else await create.mutateAsync(input);
      toast.success(game ? "Game updated" : `${values.title} added`);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the game");
    }
  });
  const errors = form.formState.errors;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent side="right" title={game ? `Edit ${game.title}` : "Add a game"}>
        <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
          <div>
            <Label htmlFor="g-title">Title</Label>
            <Input id="g-title" {...form.register("title")} aria-invalid={!!errors.title} />
            <FieldError message={errors.title?.message} />
          </div>
          <div>
            <Label htmlFor="g-tagline">Tagline</Label>
            <Input id="g-tagline" {...form.register("tagline")} />
          </div>
          <div>
            <Label htmlFor="g-desc">Description</Label>
            <Textarea id="g-desc" rows={4} {...form.register("description")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="g-status">Status</Label>
              <Select id="g-status" {...form.register("status")}>
                {GAME_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="g-accent">Accent colour</Label>
              <Input id="g-accent" type="color" className="h-10 p-1" {...form.register("accentColor")} />
              <FieldError message={errors.accentColor?.message} />
            </div>
          </div>
          <div>
            <Label>Splash art</Label>
            <div className="flex items-center gap-3">
              <div className="aspect-video w-40 overflow-hidden rounded bg-dex-screen-dark">
                {splash?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed URL
                  <img src={splash.url} alt="Splash preview" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="flex flex-col gap-1">
                <Button size="sm" variant="dark" onClick={() => setPickerOpen(true)}>{splash ? "Change" : "Choose"}</Button>
                {splash ? <Button size="sm" variant="ghost" onClick={() => setSplash(null)}>Remove</Button> : null}
              </div>
            </div>
          </div>
          <Button type="submit" disabled={create.isPending || update.isPending}>{game ? "Save changes" : "Add game"}</Button>
        </form>
        <MediaPicker open={pickerOpen} onOpenChange={setPickerOpen} onPick={(a: MediaAsset) => setSplash({ id: a.id, url: a.url })} title="Choose splash art" />
      </DialogContent>
    </Dialog>
  );
}
