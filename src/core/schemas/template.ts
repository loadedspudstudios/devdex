import { z } from "zod";
import { tiptapDoc, uuid } from "./common";

export const templateSchema = z.object({
  name: z.string().trim().min(1, "Name the template").max(80),
  titlePattern: z.string().max(200).default(""),
  bodyJson: tiptapDoc,
  defaultProfileId: uuid.nullish(),
});
export type TemplateInput = z.input<typeof templateSchema>;
export const templateUpdateSchema = templateSchema.partial();
