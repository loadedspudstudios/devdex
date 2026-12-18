"use client";
import Link from "next/link";
import { useDestinations, useProfiles } from "@/hooks/useConnections";
import { DexButton } from "@/components/device/DexButton";
import { LedIndicator, type LedState } from "@/components/device/LedIndicator";
import { Select } from "@/components/ui/input";
import { PLATFORM_ICON } from "./platformIcons";

/** One button per destination, lit when selected; the profile dropdown selects a group. */
export function PlatformSelector({
  selected,
  onChange,
  leds,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
  leds?: Record<string, LedState>;
}) {
  const { data: destinations } = useDestinations();
  const { data: profiles } = useProfiles();
  const enabled = (destinations ?? []).filter((d) => d.enabled);
  if (enabled.length === 0) {
    return (
      <p className="text-sm">
        No destinations yet. <Link className="font-semibold underline" href="/connections">Connect Discord or a webhook</Link> to publish.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase">Publish to</span>
        {profiles?.length ? (
          <Select
            aria-label="Publishing profile"
            className="h-8 w-auto py-0 text-xs"
            value=""
            onChange={(e) => {
              const p = profiles.find((x) => x.id === e.target.value);
              if (p) onChange(p.destinationIds.filter((id) => enabled.some((d) => d.id === id)));
            }}
          >
            <option value="">Profile…</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
        ) : null}
      </div>
      <ul className="flex flex-wrap gap-2">
        {enabled.map((d) => {
          const Icon = PLATFORM_ICON[d.platformKey];
          const on = selected.includes(d.id);
          return (
            <li key={d.id} className="relative">
              <DexButton
                kind="pill"
                color={on ? "accent" : "dark"}
                pressed={on}
                label={`${on ? "Deselect" : "Select"} ${d.label}`}
                onClick={() => onChange(on ? selected.filter((s) => s !== d.id) : [...selected, d.id])}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                <span className="normal-case">{d.label}</span>
                {leds?.[d.id] ? <LedIndicator state={leds[d.id]} size="sm" label={d.label} /> : null}
              </DexButton>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
