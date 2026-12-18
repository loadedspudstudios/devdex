import { describe, expect, it } from "vitest";
import { backoffSeconds, computeJobStatus, MAX_ATTEMPTS } from "@/server/publishing/worker";

describe("computeJobStatus", () => {
  it("waits while anything is in flight", () => {
    expect(computeJobStatus(["succeeded", "running"])).toBeNull();
    expect(computeJobStatus(["pending"])).toBeNull();
  });
  it("summarises finished jobs", () => {
    expect(computeJobStatus(["succeeded", "succeeded"])).toBe("succeeded");
    expect(computeJobStatus(["succeeded", "failed"])).toBe("partial");
    expect(computeJobStatus(["failed", "failed"])).toBe("failed");
    expect(computeJobStatus(["succeeded", "skipped"])).toBe("succeeded");
    expect(computeJobStatus(["skipped"])).toBe("cancelled");
  });
});

describe("backoffSeconds", () => {
  const fail = { ok: false as const, code: "platform_down" as const, message: "", retryable: true };
  it("doubles from 30 seconds", () => {
    expect([0, 1, 2, 3].map((a) => backoffSeconds(fail, a))).toEqual([30, 60, 120, 240]);
  });
  it("honours Retry-After, capped at an hour", () => {
    expect(backoffSeconds({ ...fail, retryAfterSeconds: 7 }, 3)).toBe(7);
    expect(backoffSeconds({ ...fail, retryAfterSeconds: 99999 }, 0)).toBe(3600);
  });
  it("makes 5 attempts", () => expect(MAX_ATTEMPTS).toBe(5));
});
