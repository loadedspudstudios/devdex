// src/server/adapters/types.ts — the one interface every platform implements.
import type { PlatformKey, PublishErrorCode, TiptapDoc } from "@/core/types";

export interface MediaRef {
  assetId: string;
  storagePath: string;
  mimeType: string;
  bytes: number;
  altText: string | null;
  /** Signed URL valid for 24 hours, used by adapters that link rather than upload. */
  url?: string;
}

export interface DevLogForPublish {
  id: string;
  title: string;
  bodyJson: TiptapDoc;
  versionTag: string | null;
  media: MediaRef[];
  publicUrl?: string | null;
}

export interface GameSummary {
  id: string;
  title: string;
  tagline: string | null;
  accentColor: string | null;
  dexNumber: number | null;
}

export type DecryptedCredentials = Record<string, unknown>;

export interface RenderedPost {
  title?: string; // Reddit needs one, Discord shows it as the heading
  body: string; // already converted to the platform's format
  media: MediaRef[]; // ordered, already filtered to the platform's limits
  link?: string;
  meta?: Record<string, unknown>;
}

export interface ValidationIssue {
  level: "error" | "warning";
  message: string;
}

export interface PublishContext {
  credentials: DecryptedCredentials; // never logged
  destination: { id: string; target: Record<string, unknown> };
  idempotencyKey: string; // queueId:destinationId
  fetchMedia: (ref: MediaRef) => Promise<Blob>;
}

export type PublishOutcome =
  | { ok: true; externalId: string; externalUrl?: string }
  | { ok: false; code: PublishErrorCode; message: string; retryAfterSeconds?: number; retryable: boolean };

export interface AdapterCapabilities {
  charLimit?: number;
  maxImages: number;
  maxImageBytes: number;
  supportsTitle: boolean;
  supportsMarkdown: boolean;
  requiresMedia?: boolean;
}

export interface PlatformAdapter {
  key: PlatformKey;
  capabilities: AdapterCapabilities;
  render(log: DevLogForPublish, game: GameSummary, target: unknown): RenderedPost;
  validate(post: RenderedPost, target: unknown): ValidationIssue[]; // shown in PlatformPreview
  publish(post: RenderedPost, ctx: PublishContext): Promise<PublishOutcome>;
  testConnection(
    ctx: Omit<PublishContext, "idempotencyKey" | "destination">,
  ): Promise<{ ok: boolean; account?: string; message?: string; details?: Record<string, unknown> }>;
  refreshCredentials?(creds: DecryptedCredentials): Promise<DecryptedCredentials>;
  oauth?: {
    authorizeUrl(state: string, redirectUri: string): string;
    exchangeCode(code: string, redirectUri: string): Promise<DecryptedCredentials>;
  };
}
