import { cn } from "@/lib/utils";

export type LedState = "idle" | "ok" | "busy" | "warn" | "error";

const COLORS: Record<LedState, string> = {
  idle: "bg-dex-bezel/50",
  ok: "bg-dex-led-ok",
  busy: "bg-dex-led-busy dex-led-busy",
  warn: "bg-dex-led-warn",
  error: "bg-dex-led-error",
};

const TEXT: Record<LedState, string> = { idle: "Idle", ok: "OK", busy: "Working", warn: "Warning", error: "Error" };

/** Status light. The state is also announced as text for screen readers. */
export function LedIndicator({
  state,
  label,
  size = "md",
  flash,
  className,
}: {
  state: LedState;
  label?: string;
  size?: "sm" | "md" | "lg";
  flash?: boolean;
  className?: string;
}) {
  const dim = size === "sm" ? "h-2 w-2" : size === "lg" ? "h-4 w-4" : "h-3 w-3";
  return (
    <span className={cn("inline-flex items-center", className)}>
      <span
        aria-hidden
        className={cn(
          "inline-block rounded-full shadow-[inset_0_-1px_2px_rgb(0_0_0/0.4),0_0_6px_currentColor]",
          dim,
          COLORS[state],
          flash && state === "ok" && "dex-led-flash",
        )}
      />
      <span className="sr-only">{label ? `${label}: ${TEXT[state]}` : TEXT[state]}</span>
    </span>
  );
}
