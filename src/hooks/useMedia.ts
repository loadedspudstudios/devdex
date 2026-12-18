"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MediaAsset } from "@/core/types";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/core/types";
import { apiDelete, apiGet, apiPatch, apiPost, ApiClientError } from "@/lib/api-client";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { readImageSize } from "@/lib/platform";
import { qk } from "./keys";

export type LibraryAsset = MediaAsset & { usage: string[] };

export function useMedia() {
  return useQuery({ queryKey: qk.media, queryFn: () => apiGet<LibraryAsset[]>("/media"), staleTime: 30_000 });
}

/** Client-side check that mirrors the server rules, so users get an instant, clear message. */
export function checkUpload(file: File): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return `${file.name} is not an image. Use PNG, JPEG, GIF or WebP.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) return `${file.name} is larger than 20 MB.`;
  return null;
}

/** Upload one file: ask the API for a signed URL, send the bytes to Storage, then confirm. */
export async function uploadImage(file: File, altText?: string): Promise<MediaAsset> {
  const problem = checkUpload(file);
  if (problem) throw new ApiClientError(400, "validation", problem);
  const size = await readImageSize(file);
  const { asset, upload } = await apiPost<{ asset: MediaAsset; upload: { path: string; token: string } }>(
    "/media/upload-url",
    { fileName: file.name, mimeType: file.type, bytes: file.size, width: size?.width, height: size?.height, altText },
  );
  const { error } = await supabaseBrowser().storage.from("media").uploadToSignedUrl(upload.path, upload.token, file, {
    contentType: file.type,
  });
  if (error) throw new ApiClientError(400, "upload_failed", error.message);
  return apiPost<MediaAsset>(`/media/${asset.id}/complete`);
}

export function useUpload() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, altText }: { file: File; altText?: string }) => uploadImage(file, altText),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.media }),
  });
}

export function useUpdateMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, altText }: { id: string; altText: string | null }) => apiPatch(`/media/${id}`, { altText }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.media }),
  });
}

export function useDeleteMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/media/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.media }),
  });
}
