"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUi } from "@/stores/ui";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { onWindowKeyDown } from "@/lib/platform";
import { SCREENS } from "./screens";

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

const SHEET: [string, string][] = [
  ["1 – 8", "Jump to a screen"],
  ["← / →", "Previous / next game (Dex screen)"],
  ["↑ / ↓", "Previous / next log (Dex screen)"],
  ["Ctrl + [ / Ctrl + ]", "Previous / next game"],
  ["Ctrl + S", "Save the draft now"],
  ["Ctrl + Enter", "Add to queue"],
  ["Ctrl + Shift + Enter", "Publish"],
  ["?", "Show this sheet"],
];

/** Global keys: 1 to 8 switch screens, ? opens the shortcut sheet. */
export function Shortcuts() {
  const router = useRouter();
  const open = useUi((s) => s.shortcutsOpen);
  const setOpen = useUi((s) => s.setShortcutsOpen);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "?") {
        e.preventDefault();
        setOpen(true);
        return;
      }
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= SCREENS.length) {
        e.preventDefault();
        router.push(SCREENS[n - 1].href);
      }
    };
    return onWindowKeyDown(onKey);
  }, [router, setOpen]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {SHEET.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-mono font-semibold">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
