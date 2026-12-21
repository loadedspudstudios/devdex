"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PlatformKey, TiptapDoc } from "@/core/types";
import { apiPost } from "@/lib/api-client";

export interface PreviewItem {
  destinationId: string;
  label: string;
  platformKey: PlatformKey;
  title?: string;
  body: string;
  mediaCount: number;
  charLimit: number | null;
  supportsMarkdown: boolean;
  issues: { level: "error" | "warning"; message: string }[];
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Server-rendered preview of the draft for each selected destination (debounced). */
export function usePreview(input: {
  devLogId?: string;
  gameId?: string;
  title: string;
  bodyJson: TiptapDoc;
  versionTag?: string | null;
  attachmentCount: number;
  destinationIds: string[];
}) {
  const debounced = useDebounced(input, 600);
  return useQuery({
    queryKey: ["preview", debounced],
    queryFn: () => apiPost<PreviewItem[]>("/preview", debounced),
    enabled: !!debounced.gameId && debounced.destinationIds.length > 0,
    placeholderData: (prev) => prev,
  });
}
