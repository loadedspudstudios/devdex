"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Game } from "@/core/types";
import type { GameCreateInput, GameUpdateInput } from "@/core/schemas";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { qk } from "./keys";

export function useGames(opts: { includeArchived?: boolean } = {}) {
  const archived = !!opts.includeArchived;
  return useQuery({
    queryKey: qk.games(archived),
    queryFn: () => apiGet<Game[]>(`/games${archived ? "?archived=1" : ""}`),
    staleTime: 30_000,
  });
}

export function useCreateGame() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: GameCreateInput) => apiPost<Game>("/games", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gamesAll }),
  });
}

export function useUpdateGame() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: GameUpdateInput & { id: string }) => apiPatch<Game>(`/games/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gamesAll }),
  });
}

export function useDeleteGame() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/games/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.gamesAll }),
  });
}

export function useReorderGames() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => apiPost("/games/reorder", { ids }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: qk.games(true) });
      for (const archived of [false, true]) {
        qc.setQueryData<Game[]>(qk.games(archived), (old) =>
          old ? [...old].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : old,
        );
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.gamesAll }),
  });
}
