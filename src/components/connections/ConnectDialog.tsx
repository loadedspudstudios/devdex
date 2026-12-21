"use client";
import { useState } from "react";
import { toast } from "sonner";
import type { Platform } from "@/core/types";
import { useCreateConnection, useOAuthStart } from "@/hooks/useConnections";
import { navigateTo } from "@/lib/platform";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";

/** Connect a platform: paste a webhook URL, or start the OAuth flow. */
export function ConnectDialog({ platform, onOpenChange }: { platform: Platform | null; onOpenChange: (o: boolean) => void }) {
  const create = useCreateConnection();
  const oauth = useOAuthStart();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [label, setLabel] = useState("");
  if (!platform) return null;
  const close = () => {
    setName(""); setUrl(""); setSecret(""); setLabel("");
    onOpenChange(false);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input =
      platform.key === "discord"
        ? { platformKey: "discord" as const, displayName: name, webhookUrl: url, destinationLabel: label || undefined }
        : { platformKey: "webhook" as const, displayName: name, url, signingSecret: secret || undefined, destinationLabel: label || undefined };
    create.mutate(input, {
      onSuccess: () => { toast.success(`${platform.name} connected`); close(); },
      onError: (err) => toast.error(err.message),
    });
  };
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent title={`Connect ${platform.name}`}>
        {platform.authType === "oauth2" ? (
          <div className="flex flex-col gap-3 text-sm">
            <p>You will sign in to {platform.name} and approve DevDex. Tokens are encrypted and never reach the browser.</p>
            <Button
              disabled={oauth.isPending}
              onClick={() => oauth.mutate(platform.key, { onSuccess: ({ url: to }) => navigateTo(to), onError: (err) => toast.error(err.message) })}
            >
              Continue to {platform.name}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3">
            <div>
              <Label htmlFor="c-name">Name</Label>
              <Input id="c-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder={platform.key === "discord" ? "Hexbound Discord" : "Studio site"} />
            </div>
            <div>
              <Label htmlFor="c-url">{platform.key === "discord" ? "Webhook URL" : "HTTPS endpoint"}</Label>
              <Input id="c-url" required type="url" autoComplete="off" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={platform.key === "discord" ? "https://discord.com/api/webhooks/…" : "https://example.com/devdex"} />
              <p className="mt-1 text-xs opacity-70">
                {platform.key === "discord"
                  ? "Discord: Server Settings, Integrations, Webhooks, New Webhook, Copy URL. Stored encrypted; only the last 4 characters are shown."
                  : "Must be HTTPS and publicly reachable. Stored encrypted."}
              </p>
            </div>
            {platform.key === "webhook" ? (
              <div>
                <Label htmlFor="c-secret">Signing secret (optional)</Label>
                <Input id="c-secret" type="password" autoComplete="new-password" minLength={16} value={secret} onChange={(e) => setSecret(e.target.value)} />
                <p className="mt-1 text-xs opacity-70">Each request is signed with X-DevDex-Signature: sha256=HMAC(secret, timestamp.body).</p>
              </div>
            ) : null}
            <div>
              <Label htmlFor="c-label">Destination label (optional)</Label>
              <Input id="c-label" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="#devlog" />
            </div>
            <Button type="submit" disabled={create.isPending}>{create.isPending ? "Checking…" : "Connect"}</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
