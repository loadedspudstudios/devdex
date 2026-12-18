"use client";
import { useQuery } from "@tanstack/react-query";
import type { Platform } from "@/core/types";
import { apiGet } from "@/lib/api-client";
import { qk } from "./keys";

export function usePlatforms() {
  return useQuery({ queryKey: qk.platforms, queryFn: () => apiGet<Platform[]>("/platforms"), staleTime: 10 * 60_000 });
}
