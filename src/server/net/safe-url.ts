import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** True for loopback, private, link-local, CGNAT, multicast and reserved ranges. */
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  if (v6 === "::" || v6 === "::1") return true;
  if (v6.startsWith("::ffff:")) return isPrivateAddress(v6.slice(7));
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v6);
}

export class UnsafeUrlError extends Error {}

/** SSRF guard for user-supplied outbound URLs: HTTPS only, no private or reserved targets. */
export async function assertSafeOutboundUrl(raw: string): Promise<URL> {
  // Local testing only: lets e2e tests post to a receiver on localhost. Ignored in production.
  const allowLocal = process.env.NODE_ENV !== "production" && process.env.DEVDEX_ALLOW_LOCAL_WEBHOOKS === "1";
  if (allowLocal && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(raw)) return new URL(raw);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("That is not a valid URL");
  }
  if (url.protocol !== "https:") throw new UnsafeUrlError("Webhook URLs must use HTTPS");
  if (url.username || url.password) throw new UnsafeUrlError("Webhook URLs must not contain credentials");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal")) {
    throw new UnsafeUrlError("Webhook URLs must point to a public host");
  }
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (addresses.length === 0) throw new UnsafeUrlError("That host does not resolve");
  if (addresses.some((a) => isPrivateAddress(a.address))) {
    throw new UnsafeUrlError("Webhook URLs must not point to private network addresses");
  }
  return url;
}
