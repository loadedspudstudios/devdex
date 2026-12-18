"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Connection, Destination, PublishingProfile } from "@/core/types";
import type { ConnectionCreateInput, DestinationCreateInput, ProfileInput } from "@/core/schemas";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { qk } from "./keys";

export function useConnections() {
  return useQuery({ queryKey: qk.connections, queryFn: () => apiGet<Connection[]>("/connections"), staleTime: 30_000 });
}

export function useDestinations() {
  const q = useConnections();
  return { ...q, data: q.data?.flatMap((c) => c.destinations.map((d) => ({ ...d, connectionStatus: c.status }))) };
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: qk.connections });
    void qc.invalidateQueries({ queryKey: qk.profiles });
  };
}

export function useCreateConnection() {
  const done = useInvalidate();
  return useMutation({ mutationFn: (input: ConnectionCreateInput) => apiPost<Connection>("/connections", input), onSuccess: done });
}

export function useDeleteConnection() {
  const done = useInvalidate();
  return useMutation({ mutationFn: (id: string) => apiDelete(`/connections/${id}`), onSuccess: done });
}

export function useTestConnection() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => apiPost<Connection & { testMessage?: string }>(`/connections/${id}/test`),
    onSuccess: done,
  });
}

export function useCreateDestination() {
  const done = useInvalidate();
  return useMutation({ mutationFn: (input: DestinationCreateInput) => apiPost<Destination>("/destinations", input), onSuccess: done });
}

export function useUpdateDestination() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string; label?: string; enabled?: boolean; target?: Record<string, unknown> }) =>
      apiPatch(`/destinations/${id}`, input),
    onSuccess: done,
  });
}

export function useDeleteDestination() {
  const done = useInvalidate();
  return useMutation({ mutationFn: (id: string) => apiDelete(`/destinations/${id}`), onSuccess: done });
}

export function useProfiles() {
  return useQuery({ queryKey: qk.profiles, queryFn: () => apiGet<PublishingProfile[]>("/publishing-profiles") });
}

export function useSaveProfile() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...input }: ProfileInput & { id?: string }) =>
      id ? apiPatch<PublishingProfile>(`/publishing-profiles/${id}`, input) : apiPost<PublishingProfile>("/publishing-profiles", input),
    onSuccess: done,
  });
}

export function useDeleteProfile() {
  const done = useInvalidate();
  return useMutation({ mutationFn: (id: string) => apiDelete(`/publishing-profiles/${id}`), onSuccess: done });
}

export function useOAuthStart() {
  return useMutation({ mutationFn: (platform: string) => apiGet<{ url: string }>(`/api/oauth/${platform}/start`) });
}
