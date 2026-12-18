"use client";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({
  title,
  description,
  children,
  side,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  side?: "right";
  className?: string;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <D.Content
        className={cn(
          "dex-glass fixed z-50 flex flex-col gap-4 overflow-y-auto p-5",
          side === "right"
            ? "inset-y-0 right-0 w-full max-w-md rounded-l-[var(--dex-radius-screen)]"
            : "top-1/2 left-1/2 max-h-[90vh] w-[min(92vw,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-[var(--dex-radius-screen)]",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <D.Title className="font-display text-xs leading-relaxed uppercase">{title}</D.Title>
            {description ? <D.Description className="mt-1 text-sm opacity-80">{description}</D.Description> : null}
          </div>
          <D.Close aria-label="Close" className="rounded p-1 hover:bg-black/10">
            <X className="h-4 w-4" />
          </D.Close>
        </div>
        {children}
      </D.Content>
    </D.Portal>
  );
}
