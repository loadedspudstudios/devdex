import type { TiptapDoc } from "../types";

export function emptyDoc(): TiptapDoc {
  return { type: "doc", content: [{ type: "paragraph" }] };
}

/** Build a document from plain text, one paragraph per blank-line separated block. */
export function docFromText(text: string): TiptapDoc {
  const paras = text.split(/\n{2,}/).filter((p) => p.trim().length > 0);
  if (paras.length === 0) return emptyDoc();
  return {
    type: "doc",
    content: paras.map((p) => ({ type: "paragraph", content: [{ type: "text", text: p }] })),
  };
}

export function isTiptapDoc(value: unknown): value is TiptapDoc {
  return typeof value === "object" && value !== null && (value as { type?: unknown }).type === "doc";
}
