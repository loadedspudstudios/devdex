"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDeleteMedia, useMedia, useUpdateMedia, type LibraryAsset } from "@/hooks/useMedia";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { DexScreen, ScreenHeader } from "@/components/device/DexScreen";
import { UploadZone } from "@/components/media/UploadZone";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { EmptyState, Spinner } from "@/components/ui/misc";

function AssetInspector({ asset, onClose }: { asset: LibraryAsset | null; onClose: () => void }) {
  const update = useUpdateMedia();
  const del = useDeleteMedia();
  const [alt, setAlt] = useState(asset?.altText ?? "");
  if (!asset) return null;
  const inUse = asset.usage.length > 0;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent side="right" title="Image details" description={`${asset.mimeType} · ${formatBytes(asset.bytes)}${asset.width ? ` · ${asset.width}×${asset.height}` : ""}`}>
        {asset.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL
          <img src={asset.url} alt={asset.altText ?? ""} className="max-h-72 w-full rounded object-contain" />
        ) : null}
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update.mutate({ id: asset.id, altText: alt || null }, { onSuccess: () => toast.success("Alt text saved"), onError: (err) => toast.error(err.message) });
          }}
        >
          <Label htmlFor="alt">Alt text</Label>
          <Input id="alt" value={alt} maxLength={500} onChange={(e) => setAlt(e.target.value)} placeholder="Describe the image for screen readers" />
          <Button type="submit" size="sm" disabled={update.isPending}>Save alt text</Button>
        </form>
        <div>
          <h3 className="text-xs font-semibold uppercase">Used by</h3>
          {inUse ? (
            <ul className="mt-1 list-disc pl-5 text-sm">{asset.usage.map((u) => <li key={u}>{u}</li>)}</ul>
          ) : (
            <p className="text-sm opacity-70">Not used anywhere.</p>
          )}
        </div>
        <p className="font-mono text-[11px] opacity-70">Uploaded {formatDateTime(asset.createdAt)}</p>
        <Button
          variant="danger"
          disabled={inUse || del.isPending}
          title={inUse ? "Remove it from games and logs first" : undefined}
          onClick={() => del.mutate(asset.id, { onSuccess: () => { toast.success("Deleted"); onClose(); }, onError: (e) => toast.error(e.message) })}
        >
          <Trash2 className="h-4 w-4" /> {inUse ? "In use, cannot delete" : "Delete image"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export default function MediaPage() {
  const { data, isLoading } = useMedia();
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <DexScreen label="Media Library">
      <ScreenHeader title="Media Library" />
      <div className="flex flex-col gap-4 p-4">
        <UploadZone />
        {isLoading ? (
          <Spinner />
        ) : !data?.length ? (
          <EmptyState title="No images yet. Drop your first screenshot above." />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {data.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => setOpenId(a.id)} className="group block w-full overflow-hidden rounded-lg bg-dex-screen-dark text-left">
                  <span className="block aspect-square">
                    {a.url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- signed URL
                      <img src={a.url} alt={a.altText ?? ""} className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <span className="flex justify-between bg-dex-bezel px-2 py-1 font-mono text-[10px] text-white">
                    <span>{formatBytes(a.bytes)}</span>
                    <span>{a.usage.length ? `used ×${a.usage.length}` : "unused"}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <AssetInspector key={openId} asset={data?.find((a) => a.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </DexScreen>
  );
}
