"use client";
import type { PreviewItem } from "@/hooks/usePreview";
import { Tabs, TabsContent, TabsList, TabsTrigger, Spinner } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { PLATFORM_ICON } from "./platformIcons";

/** Tabs showing exactly how the post renders on each selected destination, with counters. */
export function PlatformPreview({ items, loading }: { items: PreviewItem[] | undefined; loading: boolean }) {
  if (loading && !items) return <Spinner label="Rendering previews" />;
  if (!items?.length) return <p className="text-sm opacity-70">Select a destination to preview the post.</p>;
  return (
    <Tabs defaultValue={items[0].destinationId}>
      <TabsList aria-label="Platform previews">
        {items.map((p) => {
          const Icon = PLATFORM_ICON[p.platformKey];
          const hasError = p.issues.some((i) => i.level === "error");
          return (
            <TabsTrigger key={p.destinationId} value={p.destinationId} className="flex items-center gap-1">
              <Icon className="h-3 w-3" aria-hidden /> {p.label}
              {hasError ? <span className="text-dex-button-danger" aria-label="has problems">●</span> : null}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {items.map((p) => {
        const over = p.charLimit !== null && p.body.length > p.charLimit;
        return (
          <TabsContent key={p.destinationId} value={p.destinationId} className="flex flex-col gap-2 pt-2">
            {p.issues.length ? (
              <ul className="flex flex-col gap-1 text-xs">
                {p.issues.map((i, n) => (
                  <li key={n} role={i.level === "error" ? "alert" : undefined} className={cn("rounded px-2 py-1", i.level === "error" ? "bg-dex-led-error/25" : "bg-dex-led-warn/30")}>
                    {i.level === "error" ? "Blocked: " : "Note: "}
                    {i.message}
                  </li>
                ))}
              </ul>
            ) : null}
            {p.title ? <p className="text-sm font-bold">{p.title}</p> : null}
            <pre className="max-h-64 overflow-auto rounded bg-black/10 p-2 font-mono text-xs whitespace-pre-wrap">{p.body || "(empty)"}</pre>
            <div className="flex justify-between font-mono text-[11px]">
              <span>{p.mediaCount} image{p.mediaCount === 1 ? "" : "s"}</span>
              <span className={cn(over && "font-bold text-dex-button-danger")}>
                {p.body.length}
                {p.charLimit ? ` / ${p.charLimit}` : ""} chars
              </span>
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
