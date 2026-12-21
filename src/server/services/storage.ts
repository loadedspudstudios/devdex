import "server-only";
import type { Db } from "../db/user";

export const MEDIA_BUCKET = "media";
const SIGNED_URL_SECONDS = 60 * 60;

/** Sign many storage paths at once. Missing or failed paths map to null. */
export async function signPaths(db: Db, paths: (string | null | undefined)[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  const out = new Map<string, string>();
  if (unique.length === 0) return out;
  const { data } = await db.storage.from(MEDIA_BUCKET).createSignedUrls(unique, SIGNED_URL_SECONDS);
  for (const row of data ?? []) {
    if (row.path && row.signedUrl) out.set(row.path, row.signedUrl);
  }
  return out;
}
