import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * X-DevDex-Signature: sha256=<hex HMAC-SHA256 of `${timestamp}.${body}` keyed with the destination secret>
 * X-DevDex-Timestamp: unix seconds. Receivers should reject timestamps older than 5 minutes.
 */
export function signPayload(secret: string, timestamp: number, body: string): string {
  return "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function verifySignature(secret: string, timestamp: number, body: string, header: string, toleranceSeconds = 300): boolean {
  if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false;
  const expected = Buffer.from(signPayload(secret, timestamp, body));
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
