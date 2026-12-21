import type { TiptapMark, TiptapNode } from "../types";

export function hasMark(node: TiptapNode, type: string): TiptapMark | undefined {
  return node.marks?.find((m) => m.type === type);
}

export function children(node: TiptapNode): TiptapNode[] {
  return Array.isArray(node.content) ? node.content : [];
}

export function attr<T>(node: TiptapNode, key: string, fallback: T): T {
  const v = node.attrs?.[key];
  return (v === undefined || v === null ? fallback : v) as T;
}

/** Only http(s) and mailto links survive rendering. */
export function safeHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  const trimmed = href.trim();
  return /^(https?:|mailto:)/i.test(trimmed) ? trimmed : null;
}
