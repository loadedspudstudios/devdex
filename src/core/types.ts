// Pure shared types. No Next, React or Node imports in src/core.

export const PLATFORM_KEYS = ["discord", "webhook", "reddit", "x", "linkedin", "facebook"] as const;
export type PlatformKey = (typeof PLATFORM_KEYS)[number];

export const GAME_STATUSES = ["concept", "prototype", "alpha", "beta", "early_access", "released", "paused"] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

export const DEV_LOG_STATUSES = ["draft", "queued", "publishing", "published", "partial", "failed"] as const;
export type DevLogStatus = (typeof DEV_LOG_STATUSES)[number];

export const JOB_STATUSES = ["pending", "running", "succeeded", "partial", "failed", "cancelled"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const RESULT_STATUSES = ["pending", "running", "succeeded", "failed", "skipped"] as const;
export type ResultStatus = (typeof RESULT_STATUSES)[number];

export const ERROR_CODES = ["auth_expired", "rate_limited", "validation", "platform_down", "unknown"] as const;
export type PublishErrorCode = (typeof ERROR_CODES)[number];

export type StudioRole = "owner" | "editor" | "viewer";

export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
export interface ApiDataBody<T> {
  data: T;
}

export interface Studio {
  id: string;
  name: string;
  slug: string;
  role: StudioRole;
  settings: StudioSettings;
}

export interface StudioSettings {
  notificationEmail?: string | null;
  notifyOnFailure?: boolean;
  defaultProfileId?: string | null;
}

export interface Preferences {
  themeId?: string | null;
  sounds?: boolean;
  scanlines?: boolean;
}

export interface Me {
  id: string;
  email: string | null;
  displayName: string | null;
  activeStudio: Studio;
  studios: Studio[];
  preferences: Preferences;
}

export interface MediaAsset {
  id: string;
  studioId: string;
  storagePath: string;
  mimeType: AllowedImageType;
  bytes: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  createdAt: string;
  url: string | null; // signed URL, short-lived
}

export interface Game {
  id: string;
  studioId: string;
  title: string;
  tagline: string | null;
  description: string | null;
  status: GameStatus;
  splashAssetId: string | null;
  splashUrl: string | null;
  accentColor: string | null;
  dexNumber: number | null;
  sortOrder: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  stats?: GameStats;
}

export interface GameStats {
  logsPublished: number;
  lastPublishedAt: string | null;
  nextScheduledAt: string | null;
}

export interface DevLogAttachment {
  assetId: string;
  position: number;
  url: string | null;
  mimeType: string;
  bytes: number;
  altText: string | null;
}

export interface DevLog {
  id: string;
  studioId: string;
  gameId: string;
  title: string;
  bodyJson: TiptapDoc;
  bodyText: string;
  status: DevLogStatus;
  versionTag: string | null;
  templateId: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: DevLogAttachment[];
  links?: { platformKey: PlatformKey; label: string; url: string }[];
}

export interface Platform {
  key: PlatformKey;
  name: string;
  authType: "webhook_url" | "oauth2" | "api_key";
  charLimit: number | null;
  maxImages: number | null;
  enabled: boolean;
}

export interface Connection {
  id: string;
  platformKey: PlatformKey;
  displayName: string;
  accountHandle: string | null;
  status: "active" | "expired" | "revoked" | "error";
  expiresAt: string | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  createdAt: string;
  destinations: Destination[];
}

export interface Destination {
  id: string;
  connectionId: string;
  platformKey: PlatformKey;
  label: string;
  target: Record<string, unknown>;
  enabled: boolean;
}

export interface PublishingProfile {
  id: string;
  name: string;
  gameId: string | null;
  destinationIds: string[];
}

export interface PublishResult {
  id: string;
  destinationId: string;
  destinationLabel: string;
  platformKey: PlatformKey;
  status: ResultStatus;
  attempts: number;
  externalUrl: string | null;
  errorCode: PublishErrorCode | null;
  errorMessage: string | null;
  lastAttemptAt: string | null;
}

export interface QueueJob {
  id: string;
  devLogId: string;
  devLogTitle: string;
  gameId: string;
  gameTitle: string;
  status: JobStatus;
  scheduledFor: string | null;
  triggeredAt: string | null;
  createdAt: string;
  finishedAt: string | null;
  results: PublishResult[];
}

export interface Template {
  id: string;
  name: string;
  titlePattern: string;
  bodyJson: TiptapDoc;
  defaultProfileId: string | null;
  updatedAt: string;
}

export const THEME_TOKEN_KEYS = [
  "casing", "casing-shade", "casing-highlight",
  "screen", "screen-ink", "screen-dark", "screen-dark-ink",
  "bezel", "button-primary", "button-danger",
  "led-ok", "led-busy", "led-warn", "led-error",
] as const;
export type ThemeTokenKey = (typeof THEME_TOKEN_KEYS)[number];
export type ThemeTokens = Record<ThemeTokenKey, string>;

export interface Theme {
  id: string;
  key: string | null;
  name: string;
  builtIn: boolean;
  tokens: ThemeTokens;
}

// Minimal Tiptap / ProseMirror JSON shape.
export interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}
export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}
export interface TiptapDoc extends TiptapNode {
  type: "doc";
}
