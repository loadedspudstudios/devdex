import type { GameStatus } from "@/core/types";

export const STATUS_LABEL: Record<GameStatus, string> = {
  concept: "Concept",
  prototype: "Prototype",
  alpha: "Alpha",
  beta: "Beta",
  early_access: "Early access",
  released: "Released",
  paused: "Paused",
};

export const STATUS_CLASS: Record<GameStatus, string> = {
  concept: "bg-dex-bezel text-white border-transparent",
  prototype: "bg-dex-led-busy text-dex-bezel border-transparent",
  alpha: "bg-dex-led-warn text-dex-bezel border-transparent",
  beta: "bg-dex-button-primary text-white border-transparent",
  early_access: "bg-dex-accent text-white border-transparent",
  released: "bg-dex-led-ok text-dex-bezel border-transparent",
  paused: "bg-dex-led-error text-white border-transparent",
};
