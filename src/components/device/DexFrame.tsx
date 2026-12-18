"use client";
import { cn } from "@/lib/utils";
import { DexRail } from "./DexRail";
import { StatusBar } from "./StatusBar";
import { SpeakerGrille } from "./SpeakerGrille";
import { LedIndicator } from "./LedIndicator";

/** Outer device casing: rail on the left, screens in the middle, status bar along the bottom. */
export function DexFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1600px] gap-3 p-2 pb-20 md:p-4 md:pb-4">
      <DexRail />
      <div className="dex-casing flex min-w-0 flex-1 flex-col gap-3 rounded-[var(--dex-radius-device)] p-3 md:p-4">
        <div className="flex items-center gap-3 px-1">
          <span
            aria-hidden
            className="h-9 w-9 rounded-full border-4 border-white/80 bg-dex-led-busy shadow-[0_0_12px_var(--dex-led-busy)]"
          />
          <LedIndicator state="error" size="sm" />
          <LedIndicator state="warn" size="sm" />
          <LedIndicator state="ok" size="sm" />
          <span className="ml-2 font-display text-[10px] tracking-widest text-white/90">DEVDEX</span>
          <div className="ml-auto">
            <SpeakerGrille />
          </div>
        </div>
        <div className={cn("min-h-0 flex-1")}>{children}</div>
        <StatusBar />
      </div>
    </div>
  );
}
