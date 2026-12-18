"use client";
import { useState } from "react";
import { toast } from "sonner";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { currentOrigin } from "@/lib/platform";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type Provider = "discord" | "github";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const redirectTo = `${currentOrigin()}/auth/callback`;

  async function magicLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabaseBrowser().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
    setBusy(false);
    if (error) toast.error(error.message);
    else setSent(true);
  }

  async function oauth(provider: Provider) {
    const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider, options: { redirectTo } });
    if (error) toast.error(error.message);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="dex-casing w-full max-w-sm rounded-[var(--dex-radius-device)] p-5">
        <div className="mb-4 flex items-center gap-3">
          <span aria-hidden className="h-10 w-10 rounded-full border-4 border-white/80 bg-dex-led-busy" />
          <span className="font-display text-xs tracking-widest text-white">DEVDEX</span>
        </div>
        <div className="rounded-[calc(var(--dex-radius-screen)+6px)] bg-dex-bezel p-2">
          <div className="dex-glass flex flex-col gap-4 rounded-[var(--dex-radius-screen)] p-5">
            <h1 className="font-display text-[11px] leading-relaxed uppercase">Sign in</h1>
            {sent ? (
              <p role="status" className="text-sm">
                Check <strong>{email}</strong> for a sign-in link. You can close this tab once you have clicked it.
              </p>
            ) : (
              <form onSubmit={magicLink} className="flex flex-col gap-3">
                <div>
                  <Label htmlFor="email">E-mail</Label>
                  <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.dev" />
                </div>
                <Button type="submit" disabled={busy}>
                  {busy ? "Sending…" : "Send magic link"}
                </Button>
              </form>
            )}
            <div className="flex items-center gap-2 text-xs opacity-70">
              <span className="h-px flex-1 bg-current" /> or <span className="h-px flex-1 bg-current" />
            </div>
            <div className="flex flex-col gap-2">
              <Button variant="dark" onClick={() => oauth("discord")}>Continue with Discord</Button>
              <Button variant="dark" onClick={() => oauth("github")}>Continue with GitHub</Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
