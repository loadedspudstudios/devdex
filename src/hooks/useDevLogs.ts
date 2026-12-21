"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DevLog } from "@/core/types";
import type { DevLogCreateInput, DevLogListQuery, DevLogUpdateInput } from "@/core/schemas";
import { apiDelete, apiGet, apiPatch, apiPost, qs } from "@/lib/api-client";
import { qk } from "./keys";

export function useDevLogs(filters: Partial<DevLogListQuery> = {}, enabled = true) {
  return useQuery({
    queryKey: qk.devLogs(filters),
    queryFn: () => apiGet<DevLog[]>(`/dev-logs${qs(filters as Record<string, string>)}`),
    enabled,
  });
}

export function useDevLog(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.devLog(id ?? "none"),
    queryFn: () => apiGet<DevLog>(`/dev-logs/${id}`),
    enabled: !!id,
  });
}

export function useCreateDevLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: DevLogCreateInput) => apiPost<DevLog>("/dev-logs", input),
    onSuccess: (log) => {
      qc.setQueryData(qk.devLog(log.id), log);
      void qc.invalidateQueries({ queryKey: qk.devLogsAll });
    },
  });
}

export function useUpdateDevLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: DevLogUpdateInput & { id: string }) => apiPatch<DevLog>(`/dev-logs/${id}`, input),
    onSuccess: (log) => {
      qc.setQueryData(qk.devLog(log.id), log);
      void qc.invalidateQueries({ queryKey: qk.devLogsAll });
    },
  });
}

export function useDeleteDevLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/dev-logs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.devLogsAll }),
  });
}

export function useDuplicateDevLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost<DevLog>(`/dev-logs/${id}/duplicate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.devLogsAll }),
  });
}
