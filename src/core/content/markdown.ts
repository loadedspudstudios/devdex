import type { TiptapDoc, TiptapNode } from "../types";
import { attr, children, hasMark, safeHref } from "./walk";

/** Escape characters that Discord and Reddit markdown would interpret. */
export function escapeMarkdown(text: string): string {
  return text.replace(/([\\`*_~|[\]])/g, "\\$1");
}

function inline(nodes: TiptapNode[]): string {
  return nodes
    .map((n) => {
      if (n.type === "hardBreak") return "\n";
      if (n.type !== "text" || !n.text) return "";
      if (hasMark(n, "code")) return "`" + n.text.replace(/`/g, "ˋ") + "`";
      let out = escapeMarkdown(n.text);
      if (hasMark(n, "bold")) out = `**${out}**`;
      if (hasMark(n, "italic")) out = `*${out}*`;
      if (hasMark(n, "strike")) out = `~~${out}~~`;
      if (hasMark(n, "underline")) out = `__${out}__`;
      const link = hasMark(n, "link");
      const href = link ? safeHref(link.attrs?.href) : null;
      if (href) out = `[${out}](${href})`;
      return out;
    })
    .join("");
}

function block(node: TiptapNode, depth: number): string {
  switch (node.type) {
    case "paragraph":
      return inline(children(node));
    case "heading": {
      const level = Math.min(Math.max(attr(node, "level", 1), 1), 3);
      return `${"#".repeat(level)} ${inline(children(node))}`;
    }
    case "bulletList":
      return children(node).map((li) => listItem(li, "- ", depth)).join("\n");
    case "orderedList": {
      const start = attr(node, "start", 1);
      return children(node).map((li, i) => listItem(li, `${start + i}. `, depth)).join("\n");
    }
    case "blockquote":
      return blocks(children(node), depth)
        .split("\n")
        .map((l) => `> ${l}`)
        .join("\n");
    case "codeBlock": {
      const lang = attr(node, "language", "");
      const code = children(node).map((c) => c.text ?? "").join("");
      return "```" + lang + "\n" + code.replace(/```/g, "ˋˋˋ") + "\n```";
    }
    case "horizontalRule":
      return "---";
    default:
      return "";
  }
}

function listItem(li: TiptapNode, bullet: string, depth: number): string {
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

/** Tiptap JSON to Discord / Reddit flavoured markdown. */
export function toMarkdown(doc: TiptapDoc | TiptapNode | null | undefined): string {
  if (!doc) return "";
  return blocks(children(doc), 0).trim();
}
