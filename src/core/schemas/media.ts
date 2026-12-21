import { z } from "zod";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "../types";

export const uploadRequestSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(ALLOWED_IMAGE_TYPES, { message: "Only PNG, JPEG, GIF and WebP images are allowed" }),
  bytes: z
    .number()
    .int()
    .positive()
    .max(MAX_UPLOAD_BYTES, { message: "Images must be 20 MB or smaller" }),
  width: z.number().int().positive().nullish(),
  height: z.number().int().positive().nullish(),
  altText: z.string().max(500).nullish(),
});
export type UploadRequest = z.input<typeof uploadRequestSchema>;

export const mediaUpdateSchema = z.object({ altText: z.string().max(500).nullable() });
