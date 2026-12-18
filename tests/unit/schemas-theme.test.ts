import { describe, expect, it } from "vitest";
import builtin from "@/themes/builtin.json";
import { contrastRatio, meetsContrast } from "@/core/theme";
import { connectionCreateSchema, gameCreateSchema, publishRequestSchema, redditTargetSchema, themeTokensSchema, uploadRequestSchema } from "@/core/schemas";

describe("contrast", () => {
  it("computes WCAG ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
    expect(meetsContrast("#767676", "#FFFFFF")).toBe(true);
  });
  it("every built-in theme passes 4.5:1 on both screens", () => {
    for (const t of builtin) expect(themeTokensSchema.safeParse(t.tokens).success, t.name).toBe(true);
  });
  it("refuses a theme whose screen text fails", () => {
    const bad = { ...builtin[0].tokens, "screen-ink": "#CCCCCC", screen: "#DDDDDD" };
    const r = themeTokensSchema.safeParse(bad);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toMatch(/4.5:1/);
  });
});

describe("schemas", () => {
  it("validates games", () => {
    expect(gameCreateSchema.safeParse({ title: "Hexbound" }).success).toBe(true);
    expect(gameCreateSchema.safeParse({ title: "" }).success).toBe(false);
    expect(gameCreateSchema.safeParse({ title: "x", accentColor: "red" }).success).toBe(false);
  });
  it("refuses non-images and files over 20 MB", () => {
    expect(uploadRequestSchema.safeParse({ fileName: "a.txt", mimeType: "text/plain", bytes: 5 }).success).toBe(false);
    const big = uploadRequestSchema.safeParse({ fileName: "a.png", mimeType: "image/png", bytes: 20 * 1024 * 1024 + 1 });
    expect(big.error?.issues[0].message).toBe("Images must be 20 MB or smaller");
    expect(uploadRequestSchema.safeParse({ fileName: "a.png", mimeType: "image/png", bytes: 1000 }).success).toBe(true);
  });
  it("accepts only Discord webhook URLs for Discord", () => {
    const ok = connectionCreateSchema.safeParse({ platformKey: "discord", displayName: "D", webhookUrl: "https://discord.com/api/webhooks/123/abc-DEF_1" });
    expect(ok.success).toBe(true);
    const bad = connectionCreateSchema.safeParse({ platformKey: "discord", displayName: "D", webhookUrl: "https://evil.com/api/webhooks/1/a" });
    expect(bad.success).toBe(false);
  });
  it("needs a destination or a profile to publish", () => {
    expect(publishRequestSchema.safeParse({ devLogId: crypto.randomUUID() }).success).toBe(false);
    expect(publishRequestSchema.safeParse({ devLogId: crypto.randomUUID(), destinationIds: [crypto.randomUUID()] }).success).toBe(true);
  });
  it("normalises subreddits", () => {
    expect(redditTargetSchema.parse({ subreddit: "r/IndieDev" }).subreddit).toBe("IndieDev");
    expect(redditTargetSchema.safeParse({ subreddit: "no spaces" }).success).toBe(false);
  });
});
