"use client";
import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import type { MediaAsset } from "@/core/types";
import { checkUpload, useUpload } from "@/hooks/useMedia";
import { cn } from "@/lib/utils";
import { LedIndicator } from "@/components/device/LedIndicator";

/** Drag-and-drop or click to upload images (PNG, JPEG, GIF, WebP up to 20 MB). */
export function UploadZone({ onUploaded, compact, multiple = true }: { onUploaded?: (asset: MediaAsset) => void; compact?: boolean; multiple?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const upload = useUpload();

  async function handle(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      const problem = checkUpload(file);
      if (problem) {
        toast.error(problem);
        continue;
      }
      try {
        const asset = await upload.mutateAsync({ file });
        onUploaded?.(asset);
        toast.success(`Uploaded ${file.name}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Could not upload ${file.name}`);
      }
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void handle(e.dataTransfer.files);
      }}
      className={cn(
        "flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border text-sm",
        compact ? "p-3" : "p-6",
        over && "border-dex-accent bg-black/5",
      )}
    >
      <button type="button" onClick={() => input.current?.click()} className="flex items-center gap-2 font-semibold underline">
        <Upload className="h-4 w-4" /> {compact ? "Upload" : "Drop images here or click to upload"}
      </button>
      {upload.isPending ? <LedIndicator state="busy" label="Uploading" /> : null}
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        multiple={multiple}
        className="sr-only"
        aria-label="Upload images"
        onChange={(e) => {
          if (e.target.files) void handle(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
