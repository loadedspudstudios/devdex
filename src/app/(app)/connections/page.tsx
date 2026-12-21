"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plug, RefreshCw, Unplug } from "lucide-react";
import { toast } from "sonner";
import type { Connection, Platform } from "@/core/types";
import { useConnections, useDeleteConnection, useTestConnection } from "@/hooks/useConnections";
import { usePlatforms } from "@/hooks/usePlatforms";
import { formatDateTime } from "@/lib/utils";
import { DexScreen, ScreenHeader } from "@/components/device/DexScreen";
import { LedIndicator, type LedState } from "@/components/device/LedIndicator";
import { ConnectDialog } from "@/components/connections/ConnectDialog";
import { DestinationList } from "@/components/connections/DestinationList";
import { ProfilesPanel } from "@/components/connections/ProfilesPanel";
import { PLATFORM_ICON } from "@/components/logs/platformIcons";
import { Button } from "@/components/ui/button";
import { Badge, Spinner } from "@/components/ui/misc";

const LED: Record<Connection["status"], LedState> = { active: "ok", expired: "warn", revoked: "error", error: "error" };

function PlatformCard({ platform, connections, onConnect }: { platform: Platform; connections: Connection[]; onConnect: () => void }) {
  const test = useTestConnection();
  const del = useDeleteConnection();
  const [confirm, setConfirm] = useState<string | null>(null);
  const Icon = PLATFORM_ICON[platform.key];
  return (
    <li className="flex flex-col gap-3 rounded-lg bg-white/40 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><Icon className="h-5 w-5" aria-hidden /> {platform.name}</h2>
        {platform.enabled ? (
          <Button size="sm" variant="dark" onClick={onConnect}><Plug className="h-4 w-4" /> Connect</Button>
        ) : (
          <Badge>{platform.key === "reddit" ? "Awaiting API approval" : "Coming later"}</Badge>
        )}
      </div>
      {connections.map((c) => (
        <div key={c.id} className="flex flex-col gap-2 rounded-md border border-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <LedIndicator state={test.isPending && test.variables === c.id ? "busy" : LED[c.status]} label={c.displayName} />
              <span className="font-semibold">{c.displayName}</span>
              {c.accountHandle ? <span className="font-mono text-[11px] opacity-70">{c.accountHandle}</span> : null}
            </span>
            <span className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => test.mutate(c.id, { onSuccess: (r) => (r.status === "active" ? toast.success("Connection works") : toast.error(r.testMessage ?? "Test failed")), onError: (e) => toast.error(e.message) })}
              >
                <RefreshCw className="h-4 w-4" /> Test
              </Button>
              {c.status !== "active" && platform.authType === "oauth2" ? <Button size="sm" onClick={onConnect}>Reconnect</Button> : null}
              {confirm === c.id ? (
                <Button size="sm" variant="danger" onClick={() => del.mutate(c.id, { onSuccess: () => toast.success("Disconnected"), onError: (e) => toast.error(e.message) })}>Confirm</Button>
              ) : (
                <Button size="sm" variant="ghost" onClick={() => setConfirm(c.id)}><Unplug className="h-4 w-4" /> Disconnect</Button>
              )}
            </span>
          </div>
          {c.lastError ? <p role="alert" className="rounded bg-dex-led-error/20 px-2 py-1 text-xs">{c.lastError}</p> : null}
          <p className="font-mono text-[10px] opacity-70">
            Checked {formatDateTime(c.lastCheckedAt) || "never"}{c.expiresAt ? ` · token renews ${formatDateTime(c.expiresAt)}` : ""}
          </p>
          <DestinationList connection={c} />
        </div>
      ))}
    </li>
  );
}

function ConnectionHub() {
  const params = useSearchParams();
  const router = useRouter();
  const { data: platforms, isLoading } = usePlatforms();
  const { data: connections } = useConnections();
  const [connecting, setConnecting] = useState<Platform | null>(null);

  useEffect(() => {
    const status = params.get("oauth");
    if (!status) return;
    if (status === "connected") toast.success("Account connected");
    else toast.error(params.get("message") ?? "Connection failed");
    router.replace("/connections");
  }, [params, router]);

  const order = ["discord", "webhook", "reddit", "x", "linkedin", "facebook"];
  const sorted = [...(platforms ?? [])].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  return (
    <DexScreen label="Connection Hub">
      <ScreenHeader title="Connection Hub" />
      <div className="flex flex-col gap-6 p-4">
        {isLoading ? (
          <Spinner />
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {sorted.map((p) => (
              <PlatformCard key={p.key} platform={p} connections={(connections ?? []).filter((c) => c.platformKey === p.key)} onConnect={() => setConnecting(p)} />
            ))}
          </ul>
        )}
        <ProfilesPanel />
      </div>
      <ConnectDialog platform={connecting} onOpenChange={(o) => !o && setConnecting(null)} />
    </DexScreen>
  );
}

export default function ConnectionsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ConnectionHub />
    </Suspense>
  );
}
