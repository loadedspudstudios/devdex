"use client";
import { Switch as S, Tabs as T, Tooltip as Tip } from "radix-ui";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full border border-current px-2 py-0.5 text-[11px] font-semibold uppercase", className)}
      {...props}
    />
  );
}

export function Switch({ checked, onCheckedChange, label, id }: { checked: boolean; onCheckedChange: (v: boolean) => void; label: string; id?: string }) {
  return (
    <S.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={label}
      className="relative h-6 w-11 shrink-0 rounded-full bg-dex-bezel/40 data-[state=checked]:bg-dex-led-ok"
    >
      <S.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </S.Root>
  );
}

export const Tabs = T.Root;
export function TabsList({ className, ...props }: React.ComponentProps<typeof T.List>) {
  return <T.List className={cn("flex flex-wrap gap-1 border-b border-border", className)} {...props} />;
}
export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn("rounded-t-md px-3 py-1.5 text-xs font-semibold data-[state=active]:bg-black/10", className)}
      {...props}
    />
  );
}
export const TabsContent = T.Content;

export const TooltipProvider = Tip.Provider;
export function Tooltip({ label, children, side = "right" }: { label: string; children: React.ReactNode; side?: "right" | "top" | "bottom" | "left" }) {
  return (
    <Tip.Root delayDuration={300}>
      <Tip.Trigger asChild>{children}</Tip.Trigger>
      <Tip.Portal>
        <Tip.Content side={side} sideOffset={8} className="z-50 rounded bg-dex-bezel px-2 py-1 text-xs text-white shadow">
          {label}
        </Tip.Content>
      </Tip.Portal>
    </Tip.Root>
  );
}

export function EmptyState({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border p-8 text-center">
      <p className="text-sm font-medium">{title}</p>
      {action}
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 p-4 text-sm opacity-70">
      <span className="dex-led-busy inline-block h-2.5 w-2.5 rounded-full bg-dex-led-busy" />
      {label}…
    </div>
  );
}
