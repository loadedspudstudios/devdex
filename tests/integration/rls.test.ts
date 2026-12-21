// Runs against local Supabase (`npm run db:start`). Proves tenancy holds at the database.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { Database } from "@/server/db/types";
import type { StudioContext } from "@/server/auth";
import { createConnection } from "@/server/services/connections";
import { loadCredentials } from "@/server/publishing/credentials";
import { enqueuePublish } from "@/server/publishing/enqueue";
import { finalizeJob } from "@/server/publishing/worker";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
type Db = SupabaseClient<Database>;
const admin: Db = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });

interface TestUser {
  id: string;
  db: Db;
  studioId: string;
}

async function makeUser(name: string): Promise<TestUser> {
  const email = `${name}-${randomUUID().slice(0, 8)}@devdex.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  const db = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
  const { error: signInError } = await db.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  const { data: member } = await db.from("studio_members").select("studio_id").eq("user_id", data.user.id).single();
  return { id: data.user.id, db, studioId: member!.studio_id };
}

const ctxFor = (u: TestUser): StudioContext => ({ userId: u.id, db: u.db, studioId: u.studioId, role: "owner" }) as StudioContext;

// Discord is mocked; everything else (local Supabase) passes through.
const discordApi = setupServer(
  http.get("https://discord.com/api/webhooks/:id/:token", () => HttpResponse.json({ name: "Devlog bot", guild_id: "g1", channel_id: "c1" })),
);
beforeAll(() => discordApi.listen({ onUnhandledFrame: "bypass" }));
afterAll(() => discordApi.close());

let a: TestUser;
let b: TestUser;
let gameA: string;

beforeAll(async () => {
  [a, b] = await Promise.all([makeUser("alice"), makeUser("bob")]);
  const { data, error } = await a.db.from("games").insert({ studio_id: a.studioId, title: "Hexbound" }).select("id, dex_number").single();
  if (error) throw error;
  expect(data.dex_number).toBe(1);
  gameA = data.id;
});

describe("signup", () => {
  it("creates a profile, a studio and an owner membership", async () => {
    const { data: profile } = await a.db.from("profiles").select("id, display_name").single();
    expect(profile).toMatchObject({ id: a.id, display_name: "alice" });
    const { data: studios } = await a.db.from("studios").select("id, owner_id");
    expect(studios).toEqual([{ id: a.studioId, owner_id: a.id }]);
    const { data: members } = await a.db.from("studio_members").select("role");
    expect(members).toEqual([{ role: "owner" }]);
  });
});

describe("tenancy", () => {
  it("user B cannot read user A's games, studio or profile", async () => {
    expect((await b.db.from("games").select("id").eq("id", gameA)).data).toEqual([]);
    expect((await b.db.from("studios").select("id").eq("id", a.studioId)).data).toEqual([]);
    expect((await b.db.from("profiles").select("id").eq("id", a.id)).data).toEqual([]);
  });

  it("user B cannot write into user A's studio", async () => {
    const insert = await b.db.from("games").insert({ studio_id: a.studioId, title: "Sneaky" });
    expect(insert.error?.code).toBe("42501");
    const update = await b.db.from("games").update({ title: "Hacked" }).eq("id", gameA).select("id");
    expect(update.data).toEqual([]);
    const del = await b.db.from("games").delete().eq("id", gameA).select("id");
    expect(del.data).toEqual([]);
    const { data } = await admin.from("games").select("title").eq("id", gameA).single();
    expect(data!.title).toBe("Hexbound");
  });

  it("user B cannot add themselves to user A's studio", async () => {
    const { error } = await b.db.from("studio_members").insert({ studio_id: a.studioId, user_id: b.id, role: "owner" });
    expect(error).not.toBeNull();
  });

  it("anonymous users see only platforms and built-in themes", async () => {
    const anon = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
    expect((await anon.from("games").select("id")).data ?? []).toEqual([]);
    expect(((await anon.from("platforms").select("key")).data ?? []).length).toBeGreaterThanOrEqual(6);
  });
});

describe("connection secrets", () => {
  it("are encrypted at rest and unreadable by users", async () => {
    const conn = await createConnection(ctxFor(a), {
      platformKey: "discord",
      displayName: "Devlog channel",
      webhookUrl: "https://discord.com/api/webhooks/123/integration-secret",
    });
    const own = await a.db.from("connection_secrets").select("*").eq("connection_id", conn.id);
    expect(own.data ?? []).toEqual([]);
    expect(own.error?.code).toBe("42501");

    const { data: raw } = await admin.from("connection_secrets").select("ciphertext").eq("connection_id", conn.id).single();
    expect(Buffer.from(String(raw!.ciphertext).slice(2), "hex").toString("utf8")).not.toContain("integration-secret");
    expect(await loadCredentials(conn.id)).toEqual({ webhookUrl: "https://discord.com/api/webhooks/123/integration-secret" });

    expect((await b.db.from("connections").select("id").eq("id", conn.id)).data).toEqual([]);
  });
});

describe("publishing queue", () => {
  it("enqueues one result per destination and finalizes the job", async () => {
    const ctx = ctxFor(a);
    const conn = await createConnection(ctx, {
      platformKey: "discord",
      displayName: "Second channel",
      webhookUrl: "https://discord.com/api/webhooks/456/another-secret",
    });
    const { data: dests } = await a.db.from("destinations").select("id").eq("connection_id", conn.id);
    expect(dests!.length).toBe(1);
    const { data: log } = await a.db
      .from("dev_logs")
      .insert({ studio_id: a.studioId, game_id: gameA, title: "Fog of war", body_text: "Fog is faster." })
      .select("id")
      .single();

    const job = await enqueuePublish(ctx, { devLogId: log!.id, destinationIds: [dests![0].id], publishNow: false });
    expect(job).toMatchObject({ status: "pending", triggered: false, duplicate: false });
    const again = await enqueuePublish(ctx, { devLogId: log!.id, destinationIds: [dests![0].id], publishNow: false });
    expect(again.duplicate).toBe(true);

    const { data: results } = await a.db.from("publishing_results").select("id, status").eq("queue_id", job.queueId);
    expect(results).toEqual([{ id: expect.any(String), status: "pending" }]);
    expect((await b.db.from("publishing_queue").select("id").eq("id", job.queueId)).data).toEqual([]);

    expect((await finalizeJob(job.queueId)).status).toBeNull(); // still pending
    await admin.from("publishing_results").update({ status: "succeeded" }).eq("queue_id", job.queueId);
    expect(await finalizeJob(job.queueId)).toMatchObject({ status: "succeeded", notify: false });
    const { data: after } = await a.db.from("dev_logs").select("status, published_at").eq("id", log!.id).single();
    expect(after!.status).toBe("published");
    expect(after!.published_at).not.toBeNull();
  });
});
