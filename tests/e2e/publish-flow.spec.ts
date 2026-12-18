import { expect, test } from "@playwright/test";
import { signIn } from "./support/auth";
import { startReceiver } from "./support/receiver";

const SECRET = "e2e-signing-secret-0123456789";

test("sign in, create a game, write a log, publish to a webhook, retry a failure", async ({ page }) => {
  const receiver = startReceiver(4010, SECRET);
  try {
    await signIn(page);
    await expect(page.getByText("No games yet. Add your first game.")).toBeVisible();

    // Create a game
    await page.goto("/games?new=1");
    await page.getByLabel("Title").fill("Hexbound");
    await page.getByLabel("Tagline").fill("A hex-grid roguelike");
    await page.getByRole("button", { name: "Add game" }).click();
    await expect(page.getByRole("heading", { name: "Hexbound" })).toBeVisible();

    // Connect a custom webhook
    await page.goto("/connections");
    await page.getByRole("listitem").filter({ hasText: "Custom webhook" }).getByRole("button", { name: "Connect" }).click();
    await page.getByLabel("Name").fill("Studio site");
    await page.getByLabel("HTTPS endpoint").fill("http://localhost:4010/hook");
    await page.getByLabel("Signing secret (optional)").fill(SECRET);
    await page.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(page.getByText("Custom webhook connected")).toBeVisible();

    // Write a dev log on the Dex screen
    await page.goto("/");
    await page.getByLabel("Title").fill("Devlog #1: hello hexes");
    await page.getByLabel("Version").fill("v0.1.0");
    await page.getByRole("textbox", { name: "Dev log body" }).click();
    await page.keyboard.type("First playable build is live.");
    await page.getByRole("button", { name: /Select Studio site/ }).click();
    await expect(page.getByRole("tab", { name: /Studio site/ })).toBeVisible();

    // Publish: click opens the confirm dialog
    await page.getByRole("button", { name: /Publish now/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Publishing…")).toBeVisible();
    await expect.poll(() => receiver.received.length, { timeout: 45_000 }).toBe(1);
    expect(receiver.received[0].signatureValid).toBe(true);
    expect((receiver.received[0].body.content as { markdown: string }).markdown).toContain("First playable build");

    await page.goto("/queue");
    await expect(page.getByText("succeeded").first()).toBeVisible({ timeout: 30_000 });

    // A validation failure (4xx) is not retried automatically; Retry works after the fix.
    receiver.respondWith(422);
    await page.goto("/");
    await page.getByRole("button", { name: "New log" }).click();
    await page.getByLabel("Title").fill("Devlog #2");
    await page.getByRole("textbox", { name: "Dev log body" }).click();
    await page.keyboard.type("Second post.");
    await page.keyboard.press("Control+Shift+Enter");
    await expect(page.getByText("Publishing…")).toBeVisible();
    await page.goto("/queue");
    await expect(page.getByText("failed").first()).toBeVisible({ timeout: 45_000 });
    receiver.respondWith(200);
    await page.getByRole("button", { name: "Retry failed" }).first().click();
    await expect.poll(() => receiver.received.length, { timeout: 45_000 }).toBe(3);
    await expect(page.locator("tbody tr").first()).toContainText("succeeded", { timeout: 30_000 });
  } finally {
    await receiver.close();
  }
});

test("all 8 screens are reachable from the rail and with keys 1 to 8", async ({ page }) => {
  await signIn(page);
  const screens = ["Dex", "Game Library", "Publishing Queue", "Dev Log History", "Media Library", "Connection Hub", "Templates", "Settings"];
  const paths = ["/", "/games", "/queue", "/history", "/media", "/connections", "/templates", "/settings"];
  for (let i = 0; i < screens.length; i++) {
    await page.locator("body").press(String(i + 1));
    await expect(page).toHaveURL(new RegExp(`${paths[i]}$`));
  }
  for (let i = 0; i < screens.length; i++) {
    await page.getByRole("navigation", { name: "Screens" }).getByRole("link", { name: screens[i], exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${paths[i]}$`));
  }
});

test("uploads over 20 MB or non-images are refused with a clear message", async ({ page }) => {
  await signIn(page);
  await page.goto("/media");
  await page.getByLabel("Upload images").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByText("notes.txt is not an image. Use PNG, JPEG, GIF or WebP.")).toBeVisible();
  await page.getByLabel("Upload images").setInputFiles({ name: "huge.png", mimeType: "image/png", buffer: Buffer.alloc(20 * 1024 * 1024 + 1) });
  await expect(page.getByText("huge.png is larger than 20 MB.")).toBeVisible();
});
