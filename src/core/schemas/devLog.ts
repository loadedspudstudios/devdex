import { z } from "zod";
import { DEV_LOG_STATUSES, PLATFORM_KEYS } from "../types";
import { tiptapDoc, uuid } from "./common";

export const devLogCreateSchema = z.object({
  gameId: uuid,
  title: z.string().trim().max(120).default(""),
  bodyJson: tiptapDoc.optional(),
  versionTag: z.string().trim().max(40).nullish(),
  templateId: uuid.nullish(),
  attachmentIds: z.array(uuid).max(20).optional(),
});
export type DevLogCreateInput = z.input<typeof devLogCreateSchema>;

export const devLogUpdateSchema = z.object({
  title: z.string().trim().max(120).optional(),
  bodyJson: tiptapDoc.optional(),
  versionTag: z.string().trim().max(40).nullish(),
  gameId: uuid.optional(),
  attachmentIds: z.array(uuid).max(20).optional(),
});
export type DevLogUpdateInput = z.input<typeof devLogUpdateSchema>;

export const devLogListQuerySchema = z.object({
  gameId: uuid.optional(),
  status: z.enum(DEV_LOG_STATUSES).optional(),
  platform: z.enum(PLATFORM_KEYS).optional(),
  q: z.string().trim().max(200).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type DevLogListQuery = z.input<typeof devLogListQuerySchema>;

/** Title is optional while drafting but required to queue or publish. */
export const queueableTitle = z.string().trim().min(1, "Add a title before queueing").max(120);
