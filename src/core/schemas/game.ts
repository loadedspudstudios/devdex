import { z } from "zod";
import { GAME_STATUSES } from "../types";
import { hexColor, uuid } from "./common";

export const gameCreateSchema = z.object({
  title: z.string().trim().min(1, "Give the game a title").max(80),
  tagline: z.string().trim().max(140).nullish(),
  description: z.string().trim().max(4000).nullish(),
  status: z.enum(GAME_STATUSES).default("prototype"),
  accentColor: hexColor.nullish(),
  splashAssetId: uuid.nullish(),
});
export type GameCreateInput = z.input<typeof gameCreateSchema>;

export const gameUpdateSchema = gameCreateSchema.partial().extend({
  archived: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});
export type GameUpdateInput = z.input<typeof gameUpdateSchema>;

export const gameReorderSchema = z.object({ ids: z.array(uuid).min(1).max(500) });
