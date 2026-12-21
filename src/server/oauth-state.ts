import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { serverEnv } from "./env";

export interface OAuthState {
  userId: string;
  studioId: string;
  platform: string;
  nonce: string;
  exp: number;
}

const TTL_SECONDS = 600;

function sign(payload: string): string {
  return createHmac("sha256", serverEnv.oauthStateSecret).update(payload).digest("base64url");
}

/** A signed, 10-minute state token bound to the user and studio. */
export function createState(userId: string, studioId: string, platform: string): string {
  const state: OAuthState = { userId, studioId, platform, nonce: randomBytes(12).toString("base64url"), exp: Math.floor(Date.now() / 1000) + TTL_SECONDS };
  const payload = Buffer.from(JSON.stringify(state)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyState(token: string, platform: string): OAuthState | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const state = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as OAuthState;
    if (state.platform !== platform || state.exp < Date.now() / 1000) return null;
    return state;
  } catch {
    return null;
  }
}
