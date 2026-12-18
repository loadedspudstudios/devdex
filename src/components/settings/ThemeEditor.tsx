"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { THEME_TOKEN_KEYS, type Theme, type ThemeTokens } from "@/core/types";
import { contrastRatio } from "@/core/theme";
import { themeTokensSchema } from "@/core/schemas";
import { useSaveTheme } from "@/hooks/useThemes";
import { useUpdateMe } from "@/hooks/useMe";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { applyTokens } from "@/components/device/ThemeApplier";
import { cn } from "@/lib/utils";

/** Edit theme tokens with a live preview; saving is blocked below 4.5:1 screen contrast. */
export function ThemeEditor({ base, activeTokens, onDone }: { base: Theme; activeTokens: ThemeTokens; onDone: () => void }) {
  const [name, setName] = useState(base.builtIn ? `${base.name} (custom)` : base.name);
  const [tokens, setTokens] = useState<ThemeTokens>(base.tokens);
  const save = useSaveTheme();
  const updateMe = useUpdateMe();

  useEffect(() => {
    applyTokens(tokens); // live preview on the whole device
  }, [tokens]);
  useEffect(() => () => applyTokens(activeTokens), [activeTokens]);

  const check = themeTokensSchema.safeParse(tokens);
  const ratio = contrastRatio(tokens["screen-ink"], tokens.screen);
  const darkRatio = contrastRatio(tokens["screen-dark-ink"], tokens["screen-dark"]);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!check.success) return toast.error(check.error.issues[0].message);
        save.mutate(
          { id: base.builtIn ? undefined : base.id, name, tokens },
          {
            onSuccess: (t) => {
              updateMe.mutate({ preferences: { themeId: t.id } });
              toast.success("Theme saved and applied");
              onDone();
            },
            onError: (err) => toast.error(err.message),
          },
        );
      }}
    >
      <div>
        <Label htmlFor="th-name">Theme name</Label>
        <Input id="th-name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {THEME_TOKEN_KEYS.map((k) => (
          <label key={k} className="flex items-center gap-2 text-xs">
            <input
              type="color"
              value={tokens[k]}
              onChange={(e) => setTokens({ ...tokens, [k]: e.target.value.toUpperCase() })}
              className="h-8 w-10 cursor-pointer rounded border border-border"
              aria-label={k}
            />
            <span className="font-mono">{k}</span>
          </label>
        ))}
      </div>
      <p className={cn("rounded px-2 py-1 text-xs", ratio >= 4.5 ? "bg-dex-led-ok/25" : "bg-dex-led-error/25")} role="status">
        Screen text contrast {ratio.toFixed(2)}:1 {ratio >= 4.5 ? "passes" : "fails"} WCAG AA (4.5:1). Dark screen {darkRatio.toFixed(2)}:1.
      </p>
      <div className="flex gap-2">
        <Button type="submit" disabled={!check.success || save.isPending}>Save theme</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
