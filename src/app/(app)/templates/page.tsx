"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { TiptapDoc } from "@/core/types";
import { emptyDoc } from "@/core/content";
import { useDeleteTemplate, useSaveTemplate, useTemplates } from "@/hooks/useTemplates";
import { useDevLogs } from "@/hooks/useDevLogs";
import { DexScreen, ScreenHeader } from "@/components/device/DexScreen";
import { DevLogEditor } from "@/components/editor/DevLogEditor";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { EmptyState, Spinner } from "@/components/ui/misc";

interface Draft { id?: string; name: string; titlePattern: string; bodyJson: TiptapDoc }

function TemplateEditor({ draft, onDone }: { draft: Draft; onDone: () => void }) {
  const [d, setD] = useState(draft);
  const save = useSaveTemplate();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(d, { onSuccess: () => { toast.success("Template saved"); onDone(); }, onError: (err) => toast.error(err.message) });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="t-name">Template name</Label>
          <Input id="t-name" required maxLength={80} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="t-title">Title pattern</Label>
          <Input id="t-title" value={d.titlePattern} onChange={(e) => setD({ ...d, titlePattern: e.target.value })} placeholder="{{game.title}} {{version}} patch notes" />
        </div>
      </div>
      <p className="text-xs opacity-80">
        Placeholders: <code>{"{{game.title}}"}</code>, <code>{"{{game.tagline}}"}</code>, <code>{"{{version}}"}</code>, <code>{"{{date}}"}</code>
      </p>
      <DevLogEditor value={d.bodyJson} docKey={d.id ?? "new-template"} onChange={(bodyJson) => setD((prev) => ({ ...prev, bodyJson }))} placeholder="## What's new in {{version}}" />
      <div className="flex gap-2">
        <Button type="submit" disabled={save.isPending}>Save template</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

function Templates() {
  const params = useSearchParams();
  const router = useRouter();
  const { data: templates, isLoading } = useTemplates();
  const { data: logs } = useDevLogs({ limit: 30 });
  const del = useDeleteTemplate();
  const [newDraft, setEditing] = useState<Draft | null>(null);
  const editId = params.get("id");
  const fromParam = editId ? templates?.find((x) => x.id === editId) : undefined;
  const editing: Draft | null = fromParam
    ? { id: fromParam.id, name: fromParam.name, titlePattern: fromParam.titlePattern, bodyJson: fromParam.bodyJson }
    : newDraft;

  const done = () => {
    setEditing(null);
    router.replace("/templates");
  };
  return (
    <DexScreen label="Templates">
      <ScreenHeader title="Templates">
        {!editing ? (
          <>
            {logs?.length ? (
              <Select
                aria-label="New template from a log"
                className="h-8 w-auto py-0 text-xs"
                value=""
                onChange={(e) => {
                  const l = logs.find((x) => x.id === e.target.value);
                  if (l) setEditing({ name: `${l.title || "Log"} template`, titlePattern: l.title, bodyJson: l.bodyJson });
                }}
              >
                <option value="">From a log…</option>
                {logs.map((l) => <option key={l.id} value={l.id}>{l.title || "Untitled draft"}</option>)}
              </Select>
            ) : null}
            <Button size="sm" onClick={() => setEditing({ name: "", titlePattern: "{{game.title}} {{version}}", bodyJson: emptyDoc() })}>
              <Plus className="h-4 w-4" /> New template
            </Button>
          </>
        ) : null}
      </ScreenHeader>
      <div className="p-4">
        {editing ? (
          <TemplateEditor key={editing.id ?? "new"} draft={editing} onDone={done} />
        ) : isLoading ? (
          <Spinner />
        ) : !templates?.length ? (
          <EmptyState title="No templates yet. Create one for patch notes or weekly devlogs." />
        ) : (
          <ul className="flex flex-col gap-2">
            {templates.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/40 p-3">
                <button type="button" className="text-left" onClick={() => router.replace(`/templates?id=${t.id}`)}>
                  <span className="font-semibold">{t.name}</span>
                  <span className="block font-mono text-xs opacity-70">{t.titlePattern || "(no title pattern)"}</span>
                </button>
                <Button size="icon" variant="ghost" aria-label={`Delete ${t.name}`} onClick={() => del.mutate(t.id, { onError: (e) => toast.error(e.message) })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DexScreen>
  );
}

export default function TemplatesPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Templates />
    </Suspense>
  );
}
