"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDeleteProfile, useDestinations, useProfiles, useSaveProfile } from "@/hooks/useConnections";
import { useGames } from "@/hooks/useGames";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";

/** Publishing profiles: named groups of destinations, optionally the default for a game. */
export function ProfilesPanel() {
  const { data: profiles } = useProfiles();
  const { data: destinations } = useDestinations();
  const { data: games } = useGames();
  const save = useSaveProfile();
  const del = useDeleteProfile();
  const [name, setName] = useState("");
  const [gameId, setGameId] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <section aria-labelledby="profiles-h" className="flex flex-col gap-3 rounded-lg bg-white/40 p-4">
      <h2 id="profiles-h" className="font-semibold">Publishing profiles</h2>
      {profiles?.length ? (
        <ul className="flex flex-col gap-1">
          {profiles.map((p) => (
            <li key={p.id} className="flex items-center justify-between rounded bg-black/10 px-2 py-1 text-sm">
              <span>
                <strong>{p.name}</strong>{" "}
                <span className="opacity-70">
                  {p.destinationIds.map((id) => destinations?.find((d) => d.id === id)?.label).filter(Boolean).join(", ") || "no destinations"}
                </span>
              </span>
              <Button size="icon" variant="ghost" aria-label={`Delete ${p.name}`} onClick={() => del.mutate(p.id)}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No profiles yet. Group destinations to select them in one click." />
      )}
      {destinations?.length ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(
              { name, gameId: gameId || null, destinationIds: picked },
              { onSuccess: () => { setName(""); setGameId(""); setPicked([]); toast.success("Profile saved"); }, onError: (err) => toast.error(err.message) },
            );
          }}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label htmlFor="pf-name">Profile name</Label>
              <Input id="pf-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Everywhere" />
            </div>
            <div>
              <Label htmlFor="pf-game">Default for game (optional)</Label>
              <Select id="pf-game" value={gameId} onChange={(e) => setGameId(e.target.value)}>
                <option value="">None</option>
                {games?.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
              </Select>
            </div>
          </div>
          <fieldset className="flex flex-wrap gap-3 text-sm">
            <legend className="mb-1 text-xs font-semibold uppercase">Destinations</legend>
            {destinations.map((d) => (
              <label key={d.id} className="flex items-center gap-1">
                <input type="checkbox" checked={picked.includes(d.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, d.id] : picked.filter((x) => x !== d.id))} />
                {d.label}
              </label>
            ))}
          </fieldset>
          <Button type="submit" size="sm" disabled={save.isPending || picked.length === 0}>Save profile</Button>
        </form>
      ) : null}
    </section>
  );
}
