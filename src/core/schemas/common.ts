import { z } from "zod";
import type { TiptapDoc } from "../types";

export const uuid = z.uuid();
export const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Use a hex colour like #C8102E");
export const tiptapDoc: z.ZodType<TiptapDoc> = z
  .object({ type: z.literal("doc"), content: z.array(z.any()).optional() })
  .passthrough() as unknown as z.ZodType<TiptapDoc>;
