"use client";
import { useState } from "react";
import { GripVertical, ImagePlus, X } from "lucide-react";
import type { DevLogAttachment, MediaAsset } from "@/core/types";
import { UploadZone } from "@/components/media/UploadZone";
import { MediaPicker } from "@/components/media/MediaPicker";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";

export function assetToAttachment(a: MediaAsset, position: number): DevLogAttachment {
  return { assetId: a.id, position, url: a.url, mimeType: a.mimeType, bytes: a.bytes, altText: a.altText };
}

/** Drag-and-drop uploads, Media Library picks, drag to reorder, and per-platform limit warnings. */
export function AttachmentTray({
  value,
  onChange,
  maxImages,
  pickerOpen,
  setPickerOpen,
}: {
  value: DevLogAttachment[];
  onChange: (next: DevLogAttachment[]) => void;
  maxImages: number | null;
  pickerOpen: boolean;
  setPickerOpen: (open: boolean) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const add = (a: MediaAsset) => {
    if (value.some((v) => v.assetId === a.id)) return;
    onChange([...value, assetToAttachment(a, value.length)]);
  };
  const move = (from: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next.map((n, i) => ({ ...n, position: i })));
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase">Attachments ({value.length})</span>
        <Button size="sm" variant="ghost" onClick={() => setPickerOpen(true)}>
          <ImagePlus className="h-4 w-4" /> Media Library
        </Button>
      </div>
      {maxImages !== null && value.length > maxImages ? (
        <p role="alert" className="rounded bg-dex-led-warn/30 px-2 py-1 text-xs">
          A selected platform takes at most {maxImages} image{maxImages === 1 ? "" : "s"}; extras are left off there.
        </p>
      ) : null}
      {value.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Attached images">
          {value.map((a, i) => (
            <li
              key={a.assetId}
              draggable
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== i) move(dragIndex, i);
                setDragIndex(null);
              }}
              className="group relative h-20 w-24 overflow-hidden rounded-md bg-dex-screen-dark"
            >
              {a.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- signed URL
                <img src={a.url} alt={a.altText ?? `Attachment ${i + 1}`} className="h-full w-full object-cover" />
              ) : null}
              <span className="absolute top-1 left-1 rounded bg-black/60 p-0.5 text-white" aria-hidden>
                <GripVertical className="h-3 w-3" />
              </span>
              <span className="absolute bottom-0 left-0 bg-black/60 px-1 font-mono text-[9px] text-white">{formatBytes(a.bytes)}</span>
              <button
                type="button"
                aria-label={`Remove attachment ${i + 1}`}
                onClick={() => onChange(value.filter((v) => v.assetId !== a.assetId).map((n, j) => ({ ...n, position: j })))}
                className="absolute top-1 right-1 rounded bg-black/60 p-0.5 text-white"
              >
                <X className="h-3 w-3" />
              </button>
              <span className="sr-only">
                <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)}>Move earlier</button>
                <button type="button" disabled={i === value.length - 1} onClick={() => move(i, i + 1)}>Move later</button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <UploadZone compact onUploaded={add} />
      <MediaPicker open={pickerOpen} onOpenChange={setPickerOpen} onPick={add} title="Attach from Media Library" />
    </div>
  );
}
