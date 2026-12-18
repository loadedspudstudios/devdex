import { z } from "zod";
import { uuid } from "./common";

export const discordWebhookUrl = z
  .string()
  .trim()
  .regex(
    /^https:\/\/(?:canary\.|ptb\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/,
    "Paste a Discord webhook URL (Server Settings, Integrations, Webhooks)",
  );

export const connectionCreateSchema = z.discriminatedUnion("platformKey", [
  z.object({
    platformKey: z.literal("discord"),
    displayName: z.string().trim().min(1).max(80),
    webhookUrl: discordWebhookUrl,
    destinationLabel: z.string().trim().max(80).optional(),
  }),
  z.object({
    platformKey: z.literal("webhook"),
    displayName: z.string().trim().min(1).max(80),
    url: z.url({ protocol: /^https?$/, message: "Enter a full https:// URL" }),
    signingSecret: z.string().min(16, "Use at least 16 characters").max(256).optional(),
    destinationLabel: z.string().trim().max(80).optional(),
  }),
]);
export type ConnectionCreateInput = z.input<typeof connectionCreateSchema>;

export const destinationCreateSchema = z.object({
  connectionId: uuid,
  label: z.string().trim().min(1).max(80),
  target: z.record(z.string(), z.unknown()).default({}),
});
export type DestinationCreateInput = z.input<typeof destinationCreateSchema>;

export const destinationUpdateSchema = z.object({
  label: z.string().trim().min(1).max(80).optional(),
  target: z.record(z.string(), z.unknown()).optional(),
  enabled: z.boolean().optional(),
});

export const redditTargetSchema = z.object({
  subreddit: z
    .string()
    .trim()
    .regex(/^(?:r\/)?[A-Za-z0-9_]{2,21}$/, "Enter a subreddit like r/IndieDev")
    .transform((s) => s.replace(/^r\//, "")),
  flairId: z.string().max(64).optional(),
  flairText: z.string().max(64).optional(),
  kind: z.enum(["self", "image"]).default("self"),
});
