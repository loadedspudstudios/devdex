import type { ApiErrorBody } from "@/core/types";
import { supabaseBrowser } from "./supabase-browser";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiClientError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

let studioOverride: string | null = null;
export function setActiveStudioHeader(id: string | null) {
  studioOverride = id;
}

/** Typed fetch wrapper for /api/v1. Sends the Supabase access token as a Bearer header. */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { data } = await supabaseBrowser().auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  if (studioOverride) headers.set("X-Studio-Id", studioOverride);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  const url = path.startsWith("/api/") ? `${BASE}${path}` : `${BASE}/api/v1${path}`;
  const res = await fetch(url, { ...init, headers, body });
  const payload = (await res.json().catch(() => null)) as { data: T } | ApiErrorBody | null;
  if (!res.ok || !payload || "error" in payload) {
    const err = payload && "error" in payload ? payload.error : { code: "network", message: `Request failed (${res.status})` };
    throw new ApiClientError(res.status, err.code, err.message, "details" in err ? err.details : undefined);
  }
  return payload.data;
}

export const apiGet = <T>(path: string) => api<T>(path);
export const apiPost = <T>(path: string, json?: unknown) => api<T>(path, { method: "POST", json: json ?? {} });
export const apiPatch = <T>(path: string, json: unknown) => api<T>(path, { method: "PATCH", json });
export const apiDelete = <T>(path: string) => api<T>(path, { method: "DELETE" });

export function qs(params: Record<string, string | number | undefined | null>): string {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return entries.length ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)]))}` : "";
}
