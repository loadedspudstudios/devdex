"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/misc";
import { LedIndicator } from "./LedIndicator";
import { SCREENS } from "./screens";

/** Vertical navigation of the 8 screens; becomes a bottom bar under 768px. */
export function DexRail() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Screens"
      className="dex-casing fixed inset-x-0 bottom-0 z-30 flex justify-around gap-1 rounded-t-2xl px-2 py-2 md:static md:inset-auto md:flex-col md:justify-start md:gap-2 md:rounded-[var(--dex-radius-device)] md:px-2 md:py-4"
    >
      {SCREENS.map((s, i) => {
        const active = s.href === "/" ? pathname === "/" : pathname.startsWith(s.href);
        const Icon = s.icon;
        return (
          <Tooltip key={s.key} label={`${s.label} (${i + 1})`}>
            <Link
              href={s.href}
              aria-label={s.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "dex-press relative flex h-10 w-10 items-center justify-center rounded-xl bg-dex-casing-shade text-white md:h-11 md:w-11",
                active && "bg-dex-bezel",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              <LedIndicator state={active ? "ok" : "idle"} size="sm" className="absolute top-1 right-1" />
            </Link>
          </Tooltip>
        );
      })}
    </nav>
  );
}
