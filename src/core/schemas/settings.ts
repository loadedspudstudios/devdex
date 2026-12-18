import { z } from "zod";
import { THEME_TOKEN_KEYS } from "../types";
import { hexColor, uuid } from "./common";
import { meetsContrast } from "../theme/contrast";

const tokenShape = Object.fromEntries(THEME_TOKEN_KEYS.map((k) => [k, hexColor])) as Record<
  (typeof THEME_TOKEN_KEYS)[number],
  typeof hexColor
>;

export const themeTokensSchema = z
  .object(tokenShape)
  .refine((t) => meetsContrast(t["screen-ink"], t.screen), {
    message: "Screen text needs at least 4.5:1 contrast against the screen colour",
    path: ["screen-ink"],
  })
  .refine((t) => meetsContrast(t["screen-dark-ink"], t["screen-dark"]), {
    message: "Dark screen text needs at least 4.5:1 contrast against the dark screen colour",
    path: ["screen-dark-ink"],
  });

export const themeSchema = z.object({
  name: z.string().trim().min(1).max(40),
  tokens: themeTokensSchema,
});
export type ThemeInput = z.input<typeof themeSchema>;

export const preferencesSchema = z.object({
  themeId: uuid.nullish(),
  sounds: z.boolean().optional(),
  scanlines: z.boolean().optional(),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().max(80).nullish(),
  activeStudioId: uuid.optional(),
  preferences: preferencesSchema.optional(),
});
export type ProfileUpdateInput = z.input<typeof profileUpdateSchema>;

export const studioUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  settings: z
    .object({
      notificationEmail: z.email().nullish(),
      notifyOnFailure: z.boolean().optional(),
      defaultProfileId: uuid.nullish(),
    })
    .optional(),
});
export type StudioUpdateInput = z.input<typeof studioUpdateSchema>;
