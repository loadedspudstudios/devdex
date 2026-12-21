import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { discord } from "@/server/adapters/discord";
import { webhook } from "@/server/adapters/webhook";
import { reddit } from "@/server/adapters/reddit";
import { classifyHttp } from "@/server/adapters/errors";
import { verifySignature } from "@/server/adapters/webhook/signature";
import { docFromText } from "@/core/content";
import type { DevLogForPublish, GameSummary, PublishContext } from "@/server/adapters/types";

const DISCORD_URL = "https://discord.com/api/webhooks/123/token-abc";
const HOOK_URL = "https://1.1.1.1/devdex-hook";

const game: GameSummary = { id: "g1", title: "Hexbound", tagline: "Hex tactics", accentColor: "#E3350D", dexNumber: 1 };
const log: DevLogForPublish = {
  id: "l1",
  title: "Fog of war",
  bodyJson: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Fog is " }, { type: "text", text: "faster", marks: [{ type: "bold" }] }, { type: "text", text: " now." }] }],
  },
  versionTag: "v0.4.2",
  media: [],
  publicUrl: null,
};

function ctx(credentials: Record<string, unknown>, target: Record<string, unknown> = {}): PublishContext {
  return { credentials, destination: { id: "d1", target }, idempotencyKey: "q1:d1", fetchMedia: async () => new Blob([new Uint8Array([1])]) };
}

let lastHookRequest: { headers: Headers; body: string } | null = null;
const server = setupServer(
  http.post(DISCORD_URL, () => HttpResponse.json({ id: "m1", channel_id: "c1" })),
  http.get(DISCORD_URL, () => HttpResponse.json({ name: "Devlog bot", guild_id: "g9", channel_id: "c1" })),
  http.post(HOOK_URL, async ({ request }) => {
    lastHookRequest = { headers: request.headers, body: await request.text() };
    return HttpResponse.json({ id: "ext-7", url: "https://example.com/p/7" });
  }),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  lastHookRequest = null;
});
afterAll(() => server.close());

describe("classifyHttp", () => {
  it("maps status codes to error codes", () => {
    expect(classifyHttp(401, new Headers(), "nope")).toMatchObject({ code: "auth_expired", retryable: false });
    expect(classifyHttp(429, new Headers({ "retry-after": "12" }), "")).toMatchObject({ code: "rate_limited", retryable: true, retryAfterSeconds: 12 });
    expect(classifyHttp(422, new Headers(), "bad")).toMatchObject({ code: "validation", retryable: false });
    expect(classifyHttp(503, new Headers(), "")).toMatchObject({ code: "platform_down", retryable: true });
  });
  it("redacts secrets in platform messages", () => {
    const f = classifyHttp(400, new Headers(), `bad hook ${DISCORD_URL}`);
    expect(f.message).not.toContain("token-abc");
  });
});

describe("discord adapter", () => {
  it("renders a heading, the game and markdown", () => {
    const post = discord.render(log, game, {});
    expect(post.body).toBe("## Fog of war (v0.4.2)\n-# Hexbound\n\nFog is **faster** now.");
    expect(discord.validate(post, {})).toEqual([]);
  });
  it("truncates to 2000 characters", () => {
    const long = { ...log, bodyJson: docFromText("word ".repeat(1000)) };
    expect(discord.render(long, game, {}).body.length).toBeLessThanOrEqual(2000);
  });
  it("publishes and builds the message link", async () => {
    const out = await discord.publish(discord.render(log, game, {}), ctx({ webhookUrl: DISCORD_URL }, { guildId: "g9" }));
    expect(out).toEqual({ ok: true, externalId: "m1", externalUrl: "https://discord.com/channels/g9/c1/m1" });
  });
  it.each([
    [401, "auth_expired"],
    [429, "rate_limited"],
    [400, "validation"],
    [502, "platform_down"],
  ])("maps HTTP %i to %s", async (status, code) => {
    server.use(http.post(DISCORD_URL, () => HttpResponse.json({ message: "nope" }, { status, headers: { "retry-after": "3" } })));
    const out = await discord.publish(discord.render(log, game, {}), ctx({ webhookUrl: DISCORD_URL }));
    expect(out).toMatchObject({ ok: false, code });
  });
  it("treats network errors as retryable", async () => {
    server.use(http.post(DISCORD_URL, () => HttpResponse.error()));
    const out = await discord.publish(discord.render(log, game, {}), ctx({ webhookUrl: DISCORD_URL }));
    expect(out).toMatchObject({ ok: false, code: "platform_down", retryable: true });
  });
  it("tests the connection", async () => {
    expect(await discord.testConnection({ credentials: { webhookUrl: DISCORD_URL }, fetchMedia: async () => new Blob() })).toMatchObject({
      ok: true,
      account: "Devlog bot",
    });
  });
});

describe("webhook adapter", () => {
  it("sends a signed JSON payload", async () => {
    const secret = "a-very-long-signing-secret";
    const out = await webhook.publish(webhook.render(log, game, {}), ctx({ url: HOOK_URL, signingSecret: secret }));
    expect(out).toEqual({ ok: true, externalId: "ext-7", externalUrl: "https://example.com/p/7" });
    const req = lastHookRequest!;
    const ts = Number(req.headers.get("x-devdex-timestamp"));
    expect(verifySignature(secret, ts, req.body, req.headers.get("x-devdex-signature")!)).toBe(true);
    expect(req.headers.get("idempotency-key")).toBe("q1:d1");
    const payload = JSON.parse(req.body);
    expect(payload).toMatchObject({ event: "devlog.published", game: { title: "Hexbound" }, devLog: { title: "Fog of war", version: "v0.4.2" } });
    expect(payload.content.html).toContain("<strong>faster</strong>");
  });
  it("refuses private addresses without sending", async () => {
    const out = await webhook.publish(webhook.render(log, game, {}), ctx({ url: "https://10.0.0.5/x" }));
    expect(out).toMatchObject({ ok: false, code: "validation", retryable: false });
  });
  it("maps a 500 to a retryable failure", async () => {
    server.use(http.post(HOOK_URL, () => new HttpResponse("boom", { status: 500 })));
    const out = await webhook.publish(webhook.render(log, game, {}), ctx({ url: HOOK_URL }));
    expect(out).toMatchObject({ ok: false, code: "platform_down", retryable: true });
  });
});

describe("reddit adapter", () => {
  it("renders a title and drops images", () => {
    const post = reddit.render({ ...log, media: [{ assetId: "a", storagePath: "p", mimeType: "image/png", bytes: 1, altText: null }] }, game, {});
    expect(post.title).toBe("Hexbound: Fog of war (v0.4.2)");
    expect(post.media).toEqual([]);
    expect(reddit.validate(post, { subreddit: "IndieDev" })).toEqual([{ level: "warning", message: expect.stringMatching(/text-only/) }]);
    expect(reddit.validate(post, {}).some((i) => i.level === "error")).toBe(true);
  });
});

describe("reddit adapter (HTTP)", () => {
  const SUBMIT = "https://oauth.reddit.com/api/submit";
  const target = { subreddit: "IndieDev", flairId: "f1" };
  const post = () => reddit.render(log, game, target);

  it("submits a self post with the bearer token", async () => {
    let seen: URLSearchParams | null = null;
    let auth: string | null = null;
    server.use(
      http.post(SUBMIT, async ({ request }) => {
        auth = request.headers.get("authorization");
        seen = new URLSearchParams(await request.text());
        return HttpResponse.json({ json: { errors: [], data: { name: "t3_abc", url: "https://www.reddit.com/r/IndieDev/comments/abc/" } } });
      }),
    );
    const out = await reddit.publish(post(), ctx({ accessToken: "tok" }, target));
    expect(out).toEqual({ ok: true, externalId: "t3_abc", externalUrl: "https://www.reddit.com/r/IndieDev/comments/abc/" });
    expect(auth).toBe("Bearer tok");
    expect(seen!.get("sr")).toBe("IndieDev");
    expect(seen!.get("kind")).toBe("self");
    expect(seen!.get("flair_id")).toBe("f1");
  });
  it("maps Reddit's in-body RATELIMIT error", async () => {
    server.use(http.post(SUBMIT, () => HttpResponse.json({ json: { errors: [["RATELIMIT", "you are doing that too much", "ratelimit"]] } })));
    expect(await reddit.publish(post(), ctx({ accessToken: "tok" }, target))).toMatchObject({ ok: false, code: "rate_limited", retryable: true });
  });
  it("maps other in-body errors to validation", async () => {
    server.use(http.post(SUBMIT, () => HttpResponse.json({ json: { errors: [["SUBREDDIT_NOEXIST", "no such subreddit", "sr"]] } })));
    expect(await reddit.publish(post(), ctx({ accessToken: "tok" }, target))).toMatchObject({ ok: false, code: "validation" });
  });
  it("maps 401 to auth_expired", async () => {
    server.use(http.post(SUBMIT, () => HttpResponse.json({ message: "Unauthorized" }, { status: 401 })));
    expect(await reddit.publish(post(), ctx({ accessToken: "tok" }, target))).toMatchObject({ ok: false, code: "auth_expired" });
  });
  it("refuses a destination without a subreddit", async () => {
    expect(await reddit.publish(post(), ctx({ accessToken: "tok" }, {}))).toMatchObject({ ok: false, code: "validation" });
  });
  it("tests the connection", async () => {
    server.use(http.get("https://oauth.reddit.com/api/v1/me", () => HttpResponse.json({ name: "loadedspud" })));
    expect(await reddit.testConnection({ credentials: { accessToken: "tok" }, fetchMedia: async () => new Blob() })).toEqual({ ok: true, account: "u/loadedspud" });
  });
  it("refreshes tokens and builds the authorize URL", async () => {
    process.env.REDDIT_CLIENT_ID = "cid";
    process.env.REDDIT_CLIENT_SECRET = "csecret";
    server.use(
      http.post("https://www.reddit.com/api/v1/access_token", async ({ request }) => {
        expect(request.headers.get("authorization")).toBe("Basic " + Buffer.from("cid:csecret").toString("base64"));
        return HttpResponse.json({ access_token: "new", expires_in: 3600, scope: "submit" });
      }),
    );
    const creds = await reddit.refreshCredentials!({ refreshToken: "r1" });
    expect(creds).toMatchObject({ accessToken: "new", refreshToken: "r1" });
    const url = new URL(reddit.oauth!.authorizeUrl("st", "http://localhost:3000/cb"));
    expect(url.searchParams.get("duration")).toBe("permanent");
    expect(url.searchParams.get("scope")).toBe("identity submit flair");
  });
});

describe("webhook adapter (ping)", () => {
  it("pings the receiver", async () => {
    expect(await webhook.testConnection({ credentials: { url: HOOK_URL, signingSecret: "x".repeat(20) }, fetchMedia: async () => new Blob() })).toEqual({
      ok: true,
      account: "1.1.1.1",
    });
  });
});
