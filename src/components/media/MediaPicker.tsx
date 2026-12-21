"use client";
import type { MediaAsset } from "@/core/types";
import { useMedia } from "@/hooks/useMedia";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, Spinner } from "@/components/ui/misc";
import { UploadZone } from "./UploadZone";

/** Pick an image from the Media Library, or upload a new one. */
export function MediaPicker({
  open,
  onOpenChange,
  onPick,
  title = "Media Library",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (asset: MediaAsset) => void;
  title?: string;
}) {
  const { data, isLoading } = useMedia();
  const pick = (a: MediaAsset) => {
    onPick(a);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={title} description="Choose an image or upload a new one." className="w-[min(94vw,44rem)]">
        <UploadZone compact onUploaded={pick} multiple={false} />
        {isLoading ? (
          <Spinner />
        ) : !data?.length ? (
          <EmptyState title="No images yet. Upload your first one above." />
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {data.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => pick(a)}
                  className="block aspect-square w-full overflow-hidden rounded-md bg-dex-screen-dark focus-visible:ring-2"
                  aria-label={a.altText ? `Use ${a.altText}` : "Use this image"}
                >
                  {a.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- signed URL
                    <img src={a.url} alt={a.altText ?? ""} className="h-full w-full object-cover" />
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
