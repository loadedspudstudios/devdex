import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, fromBytea, toBytea } from "@/server/crypto/secrets";
import { redact, redactObject } from "@/server/redact";
import { isPrivateAddress, assertSafeOutboundUrl } from "@/server/net/safe-url";
import { signPayload, verifySignature } from "@/server/adapters/webhook/signature";
import { sniffImageType } from "@/server/services/sniff";

describe("AES-256-GCM secrets", () => {
  it("round-trips and uses a fresh IV per write", () => {
    const a = encryptSecret({ webhookUrl: "https://discord.com/api/webhooks/1/secret" });
    const b = encryptSecret({ webhookUrl: "https://discord.com/api/webhooks/1/secret" });
    expect(a.iv.equals(b.iv)).toBe(false);
    expect(a.ciphertext.toString("utf8")).not.toContain("secret");
    expect(decryptSecret(a)).toEqual({ webhookUrl: "https://discord.com/api/webhooks/1/secret" });
  });
  it("throws on tampering", () => {
    const a = encryptSecret({ token: "x" });
    a.ciphertext[0] ^= 0xff;
    expect(() => decryptSecret(a)).toThrow();
  });
  it("converts bytea hex", () => {
    const buf = Buffer.from([1, 2, 255]);
    expect(toBytea(buf)).toBe("\\x0102ff");
    expect(fromBytea(toBytea(buf)).equals(buf)).toBe(true);
  });
});

describe("redact", () => {
  it("removes webhook URLs, bearer tokens and token fields", () => {
    expect(redact("posting to https://discord.com/api/webhooks/123/abcDEF failed")).not.toContain("abcDEF");
    expect(redact("Authorization: Bearer abc.def.ghi")).not.toContain("abc.def");
    expect(redact('{"access_token":"tok123","x":1}')).not.toContain("tok123");
    expect(redact("https://x.com/cb?code=SECRET&state=1")).not.toContain("SECRET");
  });
  it("deep-redacts secret-looking keys", () => {
    expect(redactObject({ body: "hi", refreshToken: "r", nested: { webhookUrl: "u" } })).toEqual({
      body: "hi",
      refreshToken: "[redacted]",
      nested: { webhookUrl: "[redacted]" },
    });
  });
});

describe("SSRF guard", () => {
  it("flags private ranges", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "::1", "fd00::1", "::ffff:10.0.0.1", "100.64.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    expect(isPrivateAddress("8.8.8.8")).toBe(false);
    expect(isPrivateAddress("2606:4700::1111")).toBe(false);
  });
  it("refuses http, credentials and private IP literals", async () => {
    await expect(assertSafeOutboundUrl("http://example.com/x")).rejects.toThrow(/HTTPS/);
    await expect(assertSafeOutboundUrl("https://user:pw@example.com/")).rejects.toThrow(/credentials/);
    await expect(assertSafeOutboundUrl("https://169.254.169.254/latest")).rejects.toThrow(/private/);
    await expect(assertSafeOutboundUrl("https://localhost/")).rejects.toThrow(/public host/);
    await expect(assertSafeOutboundUrl("https://1.1.1.1/hook")).resolves.toBeInstanceOf(URL);
  });
});

describe("webhook signatures", () => {
  it("signs and verifies with a timestamp", () => {
    const ts = Math.floor(Date.now() / 1000);
    const sig = signPayload("s3cret-s3cret-s3cret", ts, '{"a":1}');
    expect(sig).toMatch(/^sha256=[0-9a-f]{64}$/);
    expect(verifySignature("s3cret-s3cret-s3cret", ts, '{"a":1}', sig)).toBe(true);
    expect(verifySignature("s3cret-s3cret-s3cret", ts, '{"a":2}', sig)).toBe(false);
    expect(verifySignature("s3cret-s3cret-s3cret", ts - 600, '{"a":1}', signPayload("s3cret-s3cret-s3cret", ts - 600, '{"a":1}'))).toBe(false);
  });
});

describe("image sniffing", () => {
  it("detects real image types from bytes", () => {
    const png = Buffer.from("89504e470d0a1a0a0000000d4948445200000280000001e0", "hex");
    expect(sniffImageType(png)).toEqual({ mime: "image/png", width: 640, height: 480 });
    const gif = Buffer.from("474946383961100020000000", "hex");
    expect(sniffImageType(gif)).toMatchObject({ mime: "image/gif", width: 16, height: 32 });
    const webp = Buffer.from("52494646000000005745425056503820", "hex");
    expect(sniffImageType(webp)?.mime).toBe("image/webp");
    expect(sniffImageType(Buffer.from("not an image at all"))).toBeNull();
  });
});
