"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarClock, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { LedIndicator, type LedState } from "@/components/device/LedIndicator";

import { prefersReducedMotion } from "@/lib/platform";
import { useSound } from "@/components/providers";

const HOLD_MS = 600;

/** Adds a job to the queue, optionally scheduled. */
export function QueueButton({ disabled, busy, onQueue }: { disabled: boolean; busy: boolean; onQueue: (scheduledFor: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("");
  return (
    <div className="flex items-center gap-1">
      <Button variant="dark" disabled={disabled || busy} onClick={() => onQueue(null)} title="Add to queue (Ctrl+Enter)">
        <ListPlus className="h-4 w-4" /> Add to queue
      </Button>
      <Button variant="dark" size="icon" disabled={disabled || busy} onClick={() => setOpen(true)} aria-label="Schedule">
        <CalendarClock className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Schedule post" description="DevDex publishes automatically at this time, even if this tab is closed.">
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!when) return;
              onQueue(new Date(when).toISOString());
              setOpen(false);
            }}
          >
            <div>
              <Label htmlFor="schedule-at">Publish at</Label>
              <Input id="schedule-at" type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} />
            </div>
            <Button type="submit">Schedule</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Big red round button: hold for 600 ms, or click to confirm in a dialog. */
export function PublishButton({ disabled, busy, state, onPublish }: { disabled: boolean; busy: boolean; state: LedState; onPublish: () => void }) {
  const [progress, setProgress] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const start = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const fired = useRef(false);
  const sound = useSound();

  const stop = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    start.current = null;
    setProgress(0);
  };
  const tick = (now: number) => {
    if (start.current === null) return;
    const p = Math.min(1, (now - start.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      fired.current = true;
      stop();
      sound("click");
      onPublish();
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => stop, []);

  const ring = prefersReducedMotion() ? 0 : progress;
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        aria-label="Publish now (hold, or click to confirm)"
        title="Hold to publish (Ctrl+Shift+Enter)"
        disabled={disabled || busy}
        onPointerDown={(e) => {
          if (disabled || busy) return;
          fired.current = false;
          start.current = e.timeStamp;
          raf.current = requestAnimationFrame(tick);
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onClick={() => {
          if (!fired.current) setConfirm(true);
          fired.current = false;
        }}
        className="dex-press relative h-20 w-20 rounded-full bg-dex-button-danger text-[10px] font-bold tracking-wide text-white uppercase disabled:opacity-50"
        style={{ backgroundImage: ring ? `conic-gradient(rgb(255 255 255 / 0.45) ${ring * 360}deg, transparent 0)` : undefined }}
      >
        {busy ? "…" : "Publish"}
      </button>
      <span className="flex items-center gap-1 font-mono text-[10px]">
        <LedIndicator state={state} size="sm" label="Publish status" flash />
        {state === "busy" ? "SENDING" : state === "ok" ? "SENT" : state === "error" ? "FAILED" : state === "warn" ? "PARTIAL" : "READY"}
      </span>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent title="Publish now?" description="This posts the dev log to every selected destination.">
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirm(false);
                onPublish();
              }}
            >
              Publish
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

