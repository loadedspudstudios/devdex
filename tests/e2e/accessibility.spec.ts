import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signIn } from "./support/auth";

const SCREENS = ["/", "/games", "/queue", "/history", "/media", "/connections", "/templates", "/settings"];

test("every screen has no serious or critical axe violations", async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page);
  for (const path of SCREENS) {
    await page.goto(path);
    await page.getByRole("navigation", { name: "Screens" }).waitFor();
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    const summary = serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
    expect(summary, `axe on ${path}`).toEqual([]);
  }
});

test("the login page passes axe", async ({ page }) => {
  await page.goto("/login");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
});
