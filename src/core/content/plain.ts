import type { TiptapDoc, TiptapNode } from "../types";
import { attr, children } from "./walk";

function inline(nodes: TiptapNode[]): string {
  return nodes.map((n) => (n.type === "hardBreak" ? "\n" : n.type === "text" ? (n.text ?? "") : "")).join("");
}

function block(node: TiptapNode, depth: number): string {
  switch (node.type) {
    case "paragraph":
    case "heading":
      return inline(children(node));
    case "bulletList":
      return children(node).map((li) => item(li, "• ", depth)).join("\n");
    case "orderedList": {
      const start = attr(node, "start", 1);
      return children(node).map((li, i) => item(li, `${start + i}. `, depth)).join("\n");
    }
    case "blockquote":
      return blocks(children(node), depth)
        .split("\n")
        .map((l) => `“${l}”`)
        .join("\n");
    case "codeBlock":
      return children(node).map((c) => c.text ?? "").join("");
    default:
      return "";
  }
}

function item(li: TiptapNode, bullet: string, depth: number): string {
  const indent = "  ".repeat(depth);
  const parts = children(li).map((c) =>
    c.type === "bulletList" || c.type === "orderedList" ? block(c, depth + 1) : block(c, depth),
  );
  const [first = "", ...rest] = parts;
  return [`${indent}${bullet}${first}`, ...rest].join("\n");
}

function blocks(nodes: TiptapNode[], depth: number): string {
  return nodes
    .map((n) => block(n, depth))
    .filter((s) => s.length > 0)
    .join("\n\n");
}

/** Tiptap JSON to plain text with line breaks (X, LinkedIn, Facebook, search). */
export function toPlainText(doc: TiptapDoc | TiptapNode | null | undefined): string {
  if (!doc) return "";
  return blocks(children(doc), 0).trim();
}
