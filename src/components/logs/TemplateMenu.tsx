"use client";
import { FileText } from "lucide-react";
import type { Game, TiptapDoc } from "@/core/types";
import { fillDocPlaceholders, fillPlaceholders, formatDate } from "@/core/content";
import { useTemplates } from "@/hooks/useTemplates";
import { Select } from "@/components/ui/input";

/** Start a draft from a template, with {{game.title}}, {{version}} and {{date}} filled in. */
export function TemplateMenu({ game, version, onApply }: { game: Game; version: string; onApply: (patch: { title: string; body: TiptapDoc }) => void }) {
  const { data } = useTemplates();
  if (!data?.length) return null;
  return (
    <label className="flex items-center gap-1 text-xs">
      <FileText className="h-4 w-4" aria-hidden />
      <span className="sr-only">Apply template</span>
      <Select
        className="h-8 w-auto py-0 text-xs"
        value=""
        onChange={(e) => {
          const t = data.find((x) => x.id === e.target.value);
          if (!t) return;
          const values = { "game.title": game.title, "game.tagline": game.tagline ?? "", version, date: formatDate(new Date()) };
          onApply({ title: fillPlaceholders(t.titlePattern, values), body: fillDocPlaceholders(t.bodyJson, values) });
        }}
      >
        <option value="">Template…</option>
        {data.map((t) => (
          <option key={t.id} value={t.id}>{t.name}</option>
        ))}
      </Select>
    </label>
  );
}
