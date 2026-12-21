"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Me } from "@/core/types";
import type { ProfileUpdateInput, StudioUpdateInput } from "@/core/schemas";
import { apiGet, apiPatch } from "@/lib/api-client";
import { qk } from "./keys";

export function useMe(enabled = true) {
  return useQuery({ queryKey: qk.me, queryFn: () => apiGet<Me>("/me"), enabled, staleTime: 60_000 });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileUpdateInput) => apiPatch<Me>("/me", input),
    onSuccess: (me, input) => {
      qc.setQueryData(qk.me, me);
      // Switching studio changes every studio-scoped query.
      if (input.activeStudioId) void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "me" });
    },
  });
}

export function useUpdateStudio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: StudioUpdateInput) => apiPatch<Me>("/studio", input),
    onSuccess: (me) => qc.setQueryData(qk.me, me),
  });
}
