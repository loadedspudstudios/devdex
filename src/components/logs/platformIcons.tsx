import { Globe, MessageCircle, Send, Share2, Webhook, type LucideIcon } from "lucide-react";
import type { PlatformKey } from "@/core/types";

export const PLATFORM_ICON: Record<PlatformKey, LucideIcon> = {
  discord: MessageCircle,
  webhook: Webhook,
  reddit: Globe,
  x: Send,
  linkedin: Share2,
  facebook: Share2,
};

export const PLATFORM_NAME: Record<PlatformKey, string> = {
  discord: "Discord",
  webhook: "Webhook",
  reddit: "Reddit",
  x: "X",
  linkedin: "LinkedIn",
  facebook: "Facebook",
};
