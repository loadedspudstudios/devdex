"use client";
import { useEffect } from "react";
import type { ThemeTokens } from "@/core/types";
import builtin from "@/themes/builtin.json";
import { useMe } from "@/hooks/useMe";
import { useThemes } from "@/hooks/useThemes";
import { useSoundToggle } from "@/components/providers";
import { setRootAttribute, setRootStyle } from "@/lib/platform";

export function applyTokens(tokens: Partial<ThemeTokens>) {
  for (const [k, v] of Object.entries(tokens)) if (v) setRootStyle(`--dex-${k}`, v);
}

/** Applies the user's chosen theme tokens, scanline and sound preferences to the document. */
export function ThemeApplier() {
  const { data: me } = useMe();
  const { data: themes } = useThemes();
  const setSound = useSoundToggle();
  const prefs = me?.preferences;
  useEffect(() => {
    const chosen = themes?.find((t) => t.id === prefs?.themeId);
    applyTokens(chosen?.tokens ?? (builtin[0].tokens as ThemeTokens));
  }, [themes, prefs?.themeId]);
  useEffect(() => {
    setRootAttribute("data-scanlines", prefs?.scanlines === false ? "off" : "on");
    setSound(!!prefs?.sounds);
  }, [prefs?.scanlines, prefs?.sounds, setSound]);
  return null;
}
