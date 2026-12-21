"use client";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** Left/right cycle games, up/down cycle logs. Mirrors the arrow keys. */
export function DPad({
  onLeft,
  onRight,
  onUp,
  onDown,
  className,
}: {
  onLeft?: () => void;
  onRight?: () => void;
  onUp?: () => void;
  onDown?: () => void;
  className?: string;
}) {
  const btn = "dex-press absolute flex items-center justify-center bg-dex-bezel text-white disabled:opacity-40";
  return (
    <div className={cn("relative h-24 w-24 shrink-0", className)} role="group" aria-label="Directional pad">
      <button type="button" aria-label="Previous log" disabled={!onUp} onClick={onUp} className={cn(btn, "top-0 left-8 h-8 w-8 rounded-t-md")}>
        <ChevronUp className="h-4 w-4" />
      </button>
      <button type="button" aria-label="Previous game" disabled={!onLeft} onClick={onLeft} className={cn(btn, "top-8 left-0 h-8 w-8 rounded-l-md")}>
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span aria-hidden className="absolute top-8 left-8 h-8 w-8 bg-dex-bezel" />
      <button type="button" aria-label="Next game" disabled={!onRight} onClick={onRight} className={cn(btn, "top-8 right-0 h-8 w-8 rounded-r-md")}>
        <ChevronRight className="h-4 w-4" />
      </button>
      <button type="button" aria-label="Next log" disabled={!onDown} onClick={onDown} className={cn(btn, "bottom-0 left-8 h-8 w-8 rounded-b-md")}>
        <ChevronDown className="h-4 w-4" />
      </button>
    </div>
  );
}
