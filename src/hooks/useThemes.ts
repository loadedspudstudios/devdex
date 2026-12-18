"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Theme } from "@/core/types";
import type { ThemeInput } from "@/core/schemas";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { qk } from "./keys";

export function useThemes() {
  return useQuery({ queryKey: qk.themes, queryFn: () => apiGet<Theme[]>("/themes"), staleTime: 5 * 60_000 });
}

export function useSaveTheme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: ThemeInput & { id?: string }) =>
      id ? apiPatch<Theme>(`/themes/${id}`, input) : apiPost<Theme>("/themes", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.themes }),
  });
}

export function useDeleteTheme() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => apiDelete(`/themes/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: qk.themes }) });
}
