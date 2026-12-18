import { NextResponse } from "next/server";

export async function GET() {
  const checks: Record<string, string> = { app: "ok" };
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error("not configured");
    const res = await fetch(`${url}/auth/v1/health`, { headers: { apikey: key }, cache: "no-store" });
    checks.supabase = res.ok ? "ok" : `error ${res.status}`;
  } catch {
    checks.supabase = "unreachable";
  }
  const healthy = Object.values(checks).every((v) => v === "ok");
  return NextResponse.json(
    { data: { status: healthy ? "ok" : "degraded", checks, time: new Date().toISOString() } },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
