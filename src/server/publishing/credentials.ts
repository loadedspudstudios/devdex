import "server-only";
import { serviceClient } from "../db/service";
import { decryptSecret, encryptSecret, fromBytea, toBytea } from "../crypto/secrets";
import type { DecryptedCredentials } from "../adapters/types";

/** Encrypt and store credentials. Service role only: connection_secrets has no RLS policies. */
export async function saveCredentials(connectionId: string, creds: DecryptedCredentials): Promise<void> {
  const enc = encryptSecret(creds);
  const { error } = await serviceClient()
    .from("connection_secrets")
    .upsert({
      connection_id: connectionId,
      ciphertext: toBytea(enc.ciphertext),
      iv: toBytea(enc.iv),
      auth_tag: toBytea(enc.authTag),
      key_version: enc.keyVersion,
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error("Could not store credentials");
}

export async function loadCredentials(connectionId: string): Promise<DecryptedCredentials> {
  const { data, error } = await serviceClient()
    .from("connection_secrets")
    .select("ciphertext, iv, auth_tag, key_version")
    .eq("connection_id", connectionId)
    .single();
  if (error || !data) throw new Error("Credentials not found for this connection");
  return decryptSecret({
    ciphertext: fromBytea(data.ciphertext),
    iv: fromBytea(data.iv),
    authTag: fromBytea(data.auth_tag),
    keyVersion: data.key_version,
  });
}

/** Show only the last four characters of a secret, e.g. "…/abcd". */
export function maskSecret(value: string): string {
  return `…/${value.slice(-4)}`;
}
