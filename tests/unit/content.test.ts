import { describe, expect, it } from "vitest";
import doc from "../fixtures/content/rich-doc.json";
import type { TiptapDoc } from "@/core/types";
import { docFromText, emptyDoc, fillDocPlaceholders, fillPlaceholders, toHtml, toMarkdown, toPlainText, truncate } from "@/core/content";

const rich = doc as TiptapDoc;

describe("toMarkdown", () => {
  it("renders headings, marks, links, lists, code and quotes", () => {
    expect(toMarkdown(rich)).toMatchInlineSnapshot(`
      "## What's new in v0.4

      Fog of war is **faster** and *prettier*. See [the wiki](https://example.com/wiki).

      - New hex tiles
      - Bug fixes
        - Crash on load

      1. Download
      2. Play

      \`\`\`ts
      const fog = true;
      \`\`\`

      > Best update yet

      Use \`npm run dev\`"
    `);
  });

  it("escapes markdown control characters in text", () => {
    const d: TiptapDoc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "a*b_c ~d~ |e| [f]" }] }] };
    expect(toMarkdown(d)).toBe("a\\*b\\_c \\~d\\~ \\|e\\| \\[f\\]");
  });

  it("drops unsafe link protocols", () => {
    const d: TiptapDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }],
    };
    expect(toMarkdown(d)).toBe("x");
    expect(toHtml(d)).toBe("<p>x</p>");
  });

  it("handles empty input", () => {
    expect(toMarkdown(null)).toBe("");
    expect(toMarkdown(emptyDoc())).toBe("");
  });
});

describe("toPlainText", () => {
  it("renders plain text with bullets and line breaks", () => {
    expect(toPlainText(rich)).toMatchInlineSnapshot(`
      "What's new in v0.4

      Fog of war is faster and prettier. See the wiki.

      • New hex tiles
      • Bug fixes
        • Crash on load

      1. Download
      2. Play

      const fog = true;

      “Best update yet”

      Use npm run dev"
    `);
  });
});

describe("toHtml", () => {
  it("renders and escapes HTML", () => {
    const html = toHtml(rich);
    expect(html).toContain("<h2>What&#39;s new in v0.4</h2>");
    expect(html).toContain('<a href="https://example.com/wiki" rel="noopener noreferrer">the wiki</a>');
    expect(html).toContain('<pre><code class="language-ts">const fog = true;</code></pre>');
    expect(html).toContain("<ul><li><p>New hex tiles</p></li>");
    const evil: TiptapDoc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "<script>alert(1)</script>" }] }] };
    expect(toHtml(evil)).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
  });
});

describe("truncate", () => {
  it("leaves short text alone", () => expect(truncate("hello", 10)).toBe("hello"));
  it("cuts on a word boundary and appends the link", () => {
    const out = truncate("one two three four five six seven", 25, "https://x.y/1");
    expect(out.length).toBeLessThanOrEqual(25);
    expect(out.endsWith("…\nhttps://x.y/1")).toBe(true);
    expect(out.startsWith("one")).toBe(true);
  });
  it("appends an ellipsis without a link", () => {
    expect(truncate("alpha beta gamma delta", 12)).toBe("alpha beta…");
  });
});

describe("placeholders", () => {
  const values = { "game.title": "Hexbound", version: "v0.4.2", date: "2026-12-18" };
  it("fills {{game.title}} and {{version}}", () => {
    expect(fillPlaceholders("{{game.title}} {{ version }} update ({{date}})", values)).toBe("Hexbound v0.4.2 update (2026-12-18)");
  });
  it("keeps unknown placeholders", () => expect(fillPlaceholders("{{nope}}", values)).toBe("{{nope}}"));
  it("fills every text node in a document", () => {
    const out = fillDocPlaceholders(docFromText("Welcome to {{game.title}}\n\nNow at {{version}}"), values);
    expect(toPlainText(out)).toBe("Welcome to Hexbound\n\nNow at v0.4.2");
  });
});
