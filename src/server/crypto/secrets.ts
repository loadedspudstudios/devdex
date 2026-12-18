import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Key: 32 random bytes, base64, in env DEVDEX_ENC_KEY_V1. Rotation adds _V2 and re-encrypts.
export const CURRENT_KEY_VERSION = 1;

export interface EncryptedSecret {
  ciphertext: Buffer;
  iv: Buffer;
  authTag: Buffer;
  keyVersion: number;
}

function key(version: number): Buffer {
  const raw = process.env[`DEVDEX_ENC_KEY_V${version}`];
  if (!raw) throw new Error(`Encryption key version ${version} is not configured`);
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) throw new Error(`Encryption key version ${version} must be 32 bytes (base64)`);
  return buf;
}

/** AES-256-GCM with a random 12-byte IV per write. */
export function encryptSecret(plain: object, keyVersion = CURRENT_KEY_VERSION): EncryptedSecret {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(keyVersion), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(plain), "utf8"), cipher.final()]);
  return { ciphertext, iv, authTag: cipher.getAuthTag(), keyVersion };
}

/** Throws if the ciphertext or tag was tampered with. */
export function decryptSecret<T = Record<string, unknown>>(row: EncryptedSecret): T {
  const decipher = createDecipheriv("aes-256-gcm", key(row.keyVersion), row.iv);
  decipher.setAuthTag(row.authTag);
  const plain = Buffer.concat([decipher.update(row.ciphertext), decipher.final()]).toString("utf8");
  return JSON.parse(plain) as T;
}

/** Postgres bytea <-> Buffer helpers for the Supabase REST API (hex format "\x..."). */
export function toBytea(buf: Buffer): string {
  return "\\x" + buf.toString("hex");
}
export function fromBytea(value: string): Buffer {
  return Buffer.from(value.startsWith("\\x") ? value.slice(2) : value, "hex");
}
