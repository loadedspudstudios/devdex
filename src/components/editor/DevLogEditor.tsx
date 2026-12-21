"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Code, Heading1, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Strikethrough } from "lucide-react";
import type { TiptapDoc } from "@/core/types";
import { cn } from "@/lib/utils";

function ToolButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("rounded p-1.5 hover:bg-black/10", active && "bg-black/15")}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor, onImage }: { editor: Editor; onImage?: () => void }) {
  const c = () => editor.chain().focus();
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const openLink = () => {
    setHref((editor.getAttributes("link").href as string | undefined) ?? "https://");
    setLinkOpen(true);
  };
  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (href.trim() === "") c().extendMarkRange("link").unsetLink().run();
    else if (/^(https?:|mailto:)/i.test(href.trim())) c().extendMarkRange("link").setLink({ href: href.trim() }).run();
    setLinkOpen(false);
  };
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-0.5 border-b border-border px-1 py-1">
      <ToolButton label="Heading 1" active={editor.isActive("heading", { level: 1 })} onClick={() => c().toggleHeading({ level: 1 }).run()}><Heading1 className="h-4 w-4" /></ToolButton>
      <ToolButton label="Heading 2" active={editor.isActive("heading", { level: 2 })} onClick={() => c().toggleHeading({ level: 2 }).run()}><Heading2 className="h-4 w-4" /></ToolButton>
      <ToolButton label="Bold" active={editor.isActive("bold")} onClick={() => c().toggleBold().run()}><Bold className="h-4 w-4" /></ToolButton>
      <ToolButton label="Italic" active={editor.isActive("italic")} onClick={() => c().toggleItalic().run()}><Italic className="h-4 w-4" /></ToolButton>
      <ToolButton label="Strikethrough" active={editor.isActive("strike")} onClick={() => c().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></ToolButton>
      <ToolButton label="Bullet list" active={editor.isActive("bulletList")} onClick={() => c().toggleBulletList().run()}><List className="h-4 w-4" /></ToolButton>
      <ToolButton label="Numbered list" active={editor.isActive("orderedList")} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></ToolButton>
      <ToolButton label="Link" active={editor.isActive("link")} onClick={openLink}><Link2 className="h-4 w-4" /></ToolButton>
      <ToolButton label="Code" active={editor.isActive("codeBlock")} onClick={() => c().toggleCodeBlock().run()}><Code className="h-4 w-4" /></ToolButton>
      <ToolButton label="Quote" active={editor.isActive("blockquote")} onClick={() => c().toggleBlockquote().run()}><Quote className="h-4 w-4" /></ToolButton>
      {onImage ? <ToolButton label="Attach image" onClick={onImage}><ImagePlus className="h-4 w-4" /></ToolButton> : null}
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent title="Add link" description="Leave empty to remove the link.">
          <form onSubmit={applyLink} className="flex flex-col gap-3">
            <div>
              <Label htmlFor="link-href">URL</Label>
              <Input id="link-href" value={href} onChange={(e) => setHref(e.target.value)} autoFocus />
            </div>
            <Button type="submit">Apply</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * Tiptap editor stored as JSON. Images go to the attachment tray rather than inline,
 * so every platform receives them as real uploads.
 */
export function DevLogEditor({
  value,
  onChange,
  onImage,
  placeholder = "What changed this week?",
  docKey,
  className,
}: {
  value: TiptapDoc;
  onChange: (doc: TiptapDoc) => void;
  onImage?: () => void;
  placeholder?: string;
  /** Changing this key replaces the editor content (switching logs). */
  docKey: string;
  className?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, protocols: ["https", "http", "mailto"], autolink: true },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    editorProps: {
      attributes: { class: "dex-prose min-h-48 px-3 py-2 text-sm", "aria-label": "Dev log body", role: "textbox", "aria-multiline": "true" },
    },
    onUpdate: ({ editor: e }) => onChange(e.getJSON() as TiptapDoc),
  });

  useEffect(() => {
    if (editor && !editor.isDestroyed) editor.commands.setContent(value, { emitUpdate: false });
    // Only when switching to a different document.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey, editor]);

  return (
    <div className={cn("rounded-md border border-border bg-white/50", className)}>
      {editor ? <Toolbar editor={editor} onImage={onImage} /> : <div className="h-9 border-b border-border" />}
      <EditorContent editor={editor} />
    </div>
  );
}
