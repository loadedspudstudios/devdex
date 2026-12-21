import type { TiptapDoc, TiptapNode } from "../types";
import { attr, children, hasMark, safeHref } from "./walk";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inline(nodes: TiptapNode[]): string {
  return nodes
    .map((n) => {
      if (n.type === "hardBreak") return "<br>";
      if (n.type !== "text" || !n.text) return "";
      let out = escapeHtml(n.text);
      if (hasMark(n, "code")) out = `<code>${out}</code>`;
      if (hasMark(n, "bold")) out = `<strong>${out}</strong>`;
      if (hasMark(n, "italic")) out = `<em>${out}</em>`;
      if (hasMark(n, "strike")) out = `<s>${out}</s>`;
      if (hasMark(n, "underline")) out = `<u>${out}</u>`;
      const link = hasMark(n, "link");
      const href = link ? safeHref(link.attrs?.href) : null;
      if (href) out = `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${out}</a>`;
      return out;
    })
    .join("");
}

function block(node: TiptapNode): string {
  switch (node.type) {
    case "paragraph":
      return `<p>${inline(children(node))}</p>`;
    case "heading": {
      const level = Math.min(Math.max(attr(node, "level", 1), 1), 6);
      return `<h${level}>${inline(children(node))}</h${level}>`;
    }
    case "bulletList":
      return `<ul>${children(node).map(block).join("")}</ul>`;
    case "orderedList": {
      const start = attr(node, "start", 1);
      return `<ol${start !== 1 ? ` start="${Number(start)}"` : ""}>${children(node).map(block).join("")}</ol>`;
    }
    case "listItem":
      return `<li>${children(node).map(block).join("")}</li>`;
    case "blockquote":
      return `<blockquote>${children(node).map(block).join("")}</blockquote>`;
    case "codeBlock": {
      const code = escapeHtml(children(node).map((c) => c.text ?? "").join(""));
      const lang = String(attr(node, "language", "")).replace(/[^\w-]/g, "");
      return `<pre><code${lang ? ` class="language-${lang}"` : ""}>${code}</code></pre>`;
    }
    case "horizontalRule":
      return "<hr>";
    case "image": {
      const src = safeHref(node.attrs?.src);
      if (!src) return "";
      return `<img src="${escapeHtml(src)}" alt="${escapeHtml(String(attr(node, "alt", "")))}">`;
    }
    default:
      return "";
  }
}

/** Tiptap JSON to sanitised HTML (custom webhooks). */
export function toHtml(doc: TiptapDoc | TiptapNode | null | undefined): string {
  if (!doc) return "";
  return children(doc).map(block).join("");
}
