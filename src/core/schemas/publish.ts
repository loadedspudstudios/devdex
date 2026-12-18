import { z } from "zod";
import { uuid } from "./common";

export const publishRequestSchema = z
  .object({
    devLogId: uuid,
    destinationIds: z.array(uuid).max(50).optional(),
    profileId: uuid.optional(),
    scheduledFor: z.iso.datetime({ offset: true }).nullish(),
    /** false = add to queue only; the user presses Publish later. */
    publishNow: z.boolean().default(true),
  })
  .refine((v) => (v.destinationIds?.length ?? 0) > 0 || !!v.profileId, {
    message: "Pick at least one destination or a publishing profile",
    path: ["destinationIds"],
  });
export type PublishRequest = z.input<typeof publishRequestSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  gameId: uuid.nullish(),
  destinationIds: z.array(uuid).max(50).default([]),
});
export type ProfileInput = z.input<typeof profileSchema>;

export const previewRequestSchema = z.object({
  devLogId: uuid.optional(),
  gameId: uuid,
  title: z.string().max(120).default(""),
  bodyJson: z.any(),
  versionTag: z.string().max(40).nullish(),
  attachmentCount: z.number().int().min(0).max(50).default(0),
  destinationIds: z.array(uuid).max(50),
});
