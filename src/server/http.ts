import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { redact } from "./redact";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = "Resource") => new ApiError(404, "not_found", `${what} not found`);
export const forbidden = (msg = "You do not have access to this studio") => new ApiError(403, "forbidden", msg);
export const badRequest = (msg: string, details?: unknown) => new ApiError(400, "bad_request", msg, details);

export function ok<T>(data: T, init?: number | ResponseInit): NextResponse {
  const status = typeof init === "number" ? init : (init?.status ?? 200);
  return NextResponse.json({ data }, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      { status: err.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return NextResponse.json(
      {
        error: {
          code: "validation",
          message: first ? first.message : "Invalid request",
          details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        },
      },
      { status: 400 },
    );
  }
  console.error("[api] unhandled error", redact(err instanceof Error ? err.message : String(err)));
  return NextResponse.json({ error: { code: "internal", message: "Something went wrong" } }, { status: 500 });
}

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw badRequest("Request body must be JSON");
  }
  return schema.parse(body);
}

export function parseQuery<T>(req: Request, schema: ZodType<T>): T {
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  return schema.parse(params);
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wrap a route handler so every thrown error becomes the standard error shape. */
export function route<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      return fail(err);
    }
  };
}

/** Throw a typed ApiError for a failed Supabase call. */
export function dbError(error: { message: string; code?: string } | null, what = "Database"): never {
  const code = error?.code;
  if (code === "42501") throw forbidden();
  if (code === "23505") throw new ApiError(409, "conflict", `${what} already exists`);
  if (code === "23503") throw badRequest(`${what} references something that does not exist`);
  throw new ApiError(500, "db_error", `${what} request failed`, { message: error?.message });
}
