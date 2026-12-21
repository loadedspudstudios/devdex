import { BookOpen, Cable, FileText, Gamepad2, History, Image, ListOrdered, Settings, type LucideIcon } from "lucide-react";

export interface ScreenDef {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
}

/** The 8 device screens, in rail order. Keys 1 to 8 jump to them. */
export const SCREENS: ScreenDef[] = [
  { key: "dex", href: "/", label: "Dex", icon: BookOpen },
  { key: "games", href: "/games", label: "Game Library", icon: Gamepad2 },
  { key: "queue", href: "/queue", label: "Publishing Queue", icon: ListOrdered },
  { key: "history", href: "/history", label: "Dev Log History", icon: History },
  { key: "media", href: "/media", label: "Media Library", icon: Image },
  { key: "connections", href: "/connections", label: "Connection Hub", icon: Cable },
  { key: "templates", href: "/templates", label: "Templates", icon: FileText },
  { key: "settings", href: "/settings", label: "Settings", icon: Settings },
];
