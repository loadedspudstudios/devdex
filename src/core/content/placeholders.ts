import type { TiptapDoc, TiptapNode } from "../types";

export interface PlaceholderValues {
  "game.title"?: string;
  "game.tagline"?: string;
  version?: string;
  date?: string;
  [key: string]: string | undefined;
}

const PATTERN = /\{\{\s*([\w.]+)\s*\}\}/g;

/** Replace {{game.title}}, {{version}}, {{date}} in a string. Unknown keys stay as written. */
export function fillPlaceholders(text: string, values: PlaceholderValues): string {
  return text.replace(PATTERN, (match, key: string) => {
    const v = values[key];
    return v === undefined ? match : v;
  });
}

function fillNode(node: TiptapNode, values: PlaceholderValues): TiptapNode {
  const next: TiptapNode = { ...node };
  if (typeof node.text === "string") next.text = fillPlaceholders(node.text, values);
  if (node.content) next.content = node.content.map((c) => fillNode(c, values));
  return next;
}

/** Return a copy of a Tiptap document with placeholders filled in every text node. */
export function fillDocPlaceholders(doc: TiptapDoc, values: PlaceholderValues): TiptapDoc {
  return fillNode(doc, values) as TiptapDoc;
}

export function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
