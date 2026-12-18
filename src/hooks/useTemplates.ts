"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Template } from "@/core/types";
import type { TemplateInput } from "@/core/schemas";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { qk } from "./keys";

export function useTemplates() {
  return useQuery({ queryKey: qk.templates, queryFn: () => apiGet<Template[]>("/templates") });
}

export function useSaveTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: TemplateInput & { id?: string }) =>
      id ? apiPatch<Template>(`/templates/${id}`, input) : apiPost<Template>("/templates", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.templates }),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/templates/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.templates }),
  });
}
