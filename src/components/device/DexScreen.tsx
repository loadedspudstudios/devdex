import { cn } from "@/lib/utils";

/** Inset glass display. Content scrolls inside; the casing never moves. */
export function DexScreen({
  tone = "primary",
  className,
  children,
  label,
  accent,
}: {
  tone?: "primary" | "secondary";
  className?: string;
  children: React.ReactNode;
  label?: string;
  accent?: boolean;
}) {
  return (
    <div className={cn("rounded-[calc(var(--dex-radius-screen)+6px)] bg-dex-bezel p-2", accent && "ring-4 ring-dex-accent/80")}>
      <section
        aria-label={label}
        data-tone={tone}
        className={cn("dex-glass h-full overflow-y-auto rounded-[var(--dex-radius-screen)]", className)}
      >
        {children}
      </section>
    </div>
  );
}

export function ScreenHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
      <h1 className="font-display text-[11px] leading-relaxed uppercase">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}
