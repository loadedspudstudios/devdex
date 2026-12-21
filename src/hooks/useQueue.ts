"use client";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QueueJob } from "@/core/types";
import type { PublishRequest } from "@/core/schemas";
import { apiGet, apiPost } from "@/lib/api-client";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { qk } from "./keys";

export function useQueue() {
  return useQuery({ queryKey: qk.queue, queryFn: () => apiGet<QueueJob[]>("/queue"), staleTime: 10_000 });
}

/** Live status: Supabase Realtime pushes queue and result changes (RLS-filtered) to refresh the LEDs. */
export function useQueueRealtime(studioId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!studioId) return;
    const supabase = supabaseBrowser();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const refresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void qc.invalidateQueries({ queryKey: qk.queue });
        void qc.invalidateQueries({ queryKey: qk.devLogsAll });
        void qc.invalidateQueries({ queryKey: qk.connections });
      }, 250);
    };
    const channel = supabase
      .channel(`queue-${studioId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "publishing_queue", filter: `studio_id=eq.${studioId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "publishing_results", filter: `studio_id=eq.${studioId}` }, refresh)
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [studioId, qc]);
}

export interface EnqueueResult {
  queueId: string;
  scheduledFor: string | null;
  triggered: boolean;
  duplicate: boolean;
}

export function usePublish() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PublishRequest) => apiPost<EnqueueResult>("/publish", input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.queue });
      void qc.invalidateQueries({ queryKey: qk.devLogsAll });
    },
  });
}

export function useQueueAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "publish" | "retry" | "cancel" }) => apiPost<QueueJob>(`/queue/${id}/${action}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.queue });
      void qc.invalidateQueries({ queryKey: qk.devLogsAll });
    },
  });
}

export function usePublishAll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<{ triggered: number }>("/queue/publish-all"),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.queue }),
  });
}
