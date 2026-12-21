"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Palette, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Me, Theme, ThemeTokens } from "@/core/types";
import builtin from "@/themes/builtin.json";
import { useMe, useUpdateMe, useUpdateStudio } from "@/hooks/useMe";
import { useDeleteTheme, useThemes } from "@/hooks/useThemes";
import { useProfiles } from "@/hooks/useConnections";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { DexScreen, ScreenHeader } from "@/components/device/DexScreen";
import { ThemeEditor } from "@/components/settings/ThemeEditor";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Spinner, Switch } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

function Swatch({ theme }: { theme: Theme }) {
  const t = theme.tokens;
  return (
    <span aria-hidden className="flex h-10 w-16 items-center justify-center rounded-md" style={{ background: t.casing }}>
      <span className="h-6 w-10 rounded-sm" style={{ background: t.screen, boxShadow: `inset 0 0 0 2px ${t.bezel}` }} />
    </span>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { data: me } = useMe();
  const { data: themes, isLoading } = useThemes();
  const updateMe = useUpdateMe();
  const delTheme = useDeleteTheme();
  const [editing, setEditing] = useState<Theme | null>(null);

  if (!me) return <Spinner />;
  const prefs = me.preferences;
  const activeTheme = themes?.find((t) => t.id === prefs.themeId) ?? themes?.[0];
  const activeTokens = (activeTheme?.tokens ?? builtin[0].tokens) as ThemeTokens;
  const setPref = (p: Parameters<typeof updateMe.mutate>[0]["preferences"]) =>
    updateMe.mutate({ preferences: p }, { onError: (e) => toast.error(e.message) });

  return (
    <DexScreen label="Settings">
      <ScreenHeader title="Settings" />
      <div className="grid gap-6 p-4 xl:grid-cols-2">
        <section aria-labelledby="theme-h" className="flex flex-col gap-3">
          <h2 id="theme-h" className="font-semibold">Theme</h2>
          {editing ? (
            <ThemeEditor base={editing} activeTokens={activeTokens} onDone={() => setEditing(null)} />
          ) : isLoading ? (
            <Spinner />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {themes?.map((t) => (
                <li key={t.id} className={cn("flex items-center gap-3 rounded-lg border-2 border-transparent bg-white/40 p-2", activeTheme?.id === t.id && "border-dex-accent")}>
                  <button type="button" className="flex flex-1 items-center gap-3 text-left" onClick={() => setPref({ themeId: t.id })} aria-pressed={activeTheme?.id === t.id}>
                    <Swatch theme={t} />
                    <span className="text-sm font-semibold">{t.name}</span>
                  </button>
                  <Button size="icon" variant="ghost" aria-label={`Customise ${t.name}`} onClick={() => setEditing(t)}><Palette className="h-4 w-4" /></Button>
                  {!t.builtIn ? (
                    <Button size="icon" variant="ghost" aria-label={`Delete ${t.name}`} onClick={() => delTheme.mutate(t.id)}><Trash2 className="h-4 w-4" /></Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="prefs-h" className="flex flex-col gap-3">
          <h2 id="prefs-h" className="font-semibold">Preferences</h2>
          <label className="flex items-center justify-between gap-2 text-sm">
            Button and publish sounds
            <Switch checked={!!prefs.sounds} onCheckedChange={(v) => setPref({ sounds: v })} label="Sounds" />
          </label>
          <label className="flex items-center justify-between gap-2 text-sm">
            Screen scanlines
            <Switch checked={prefs.scanlines !== false} onCheckedChange={(v) => setPref({ scanlines: v })} label="Scanlines" />
          </label>
          <DisplayNameForm key={me.id} me={me} />
          {me.studios.length > 1 ? (
            <div>
              <Label htmlFor="s-studio-switch">Active studio</Label>
              <Select id="s-studio-switch" value={me.activeStudio.id} onChange={(e) => updateMe.mutate({ activeStudioId: e.target.value })}>
                {me.studios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          ) : null}
        </section>

        <StudioSection key={me.activeStudio.id} me={me} />

        <section aria-labelledby="account-h" className="flex flex-col gap-3">
          <h2 id="account-h" className="font-semibold">Account</h2>
          <p className="text-sm">Signed in as <strong>{me.email}</strong></p>
          <Button
            variant="dark"
            onClick={async () => {
              await supabaseBrowser().auth.signOut();
              router.replace("/login");
            }}
          >
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </section>
      </div>
    </DexScreen>
  );
}

function DisplayNameForm({ me }: { me: Me }) {
  const updateMe = useUpdateMe();
  const [displayName, setDisplayName] = useState(me.displayName ?? "");
  return (
    <div>
      <Label htmlFor="s-display">Your display name</Label>
      <div className="flex gap-2">
        <Input id="s-display" value={displayName} maxLength={80} onChange={(e) => setDisplayName(e.target.value)} />
        <Button variant="dark" onClick={() => updateMe.mutate({ displayName }, { onSuccess: () => toast.success("Saved") })}>Save</Button>
      </div>
    </div>
  );
}

function StudioSection({ me }: { me: Me }) {
  const updateStudio = useUpdateStudio();
  const { data: profiles } = useProfiles();
  const isOwner = me.activeStudio.role === "owner";
  const [studioName, setStudioName] = useState(me.activeStudio.name);
  const [email, setEmail] = useState(me.activeStudio.settings.notificationEmail ?? me.email ?? "");
  return (
        <section aria-labelledby="studio-h" className="flex flex-col gap-3">
          <h2 id="studio-h" className="font-semibold">Studio</h2>
          {!isOwner ? <p className="text-sm opacity-70">Only the studio owner can change these settings.</p> : null}
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              updateStudio.mutate(
                { name: studioName, settings: { notificationEmail: email || null } },
                { onSuccess: () => toast.success("Studio saved"), onError: (err) => toast.error(err.message) },
              );
            }}
          >
            <div>
              <Label htmlFor="s-name">Studio name</Label>
              <Input id="s-name" disabled={!isOwner} required maxLength={80} value={studioName} onChange={(e) => setStudioName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="s-email">Notification e-mail</Label>
              <Input id="s-email" disabled={!isOwner} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <label className="flex items-center justify-between gap-2 text-sm">
              E-mail me when a publish fails
              <Switch
                checked={!!me.activeStudio.settings.notifyOnFailure}
                onCheckedChange={(v) => updateStudio.mutate({ settings: { notifyOnFailure: v, notificationEmail: email || null } })}
                label="Failure e-mails"
              />
            </label>
            <div>
              <Label htmlFor="s-profile">Default publishing profile</Label>
              <Select
                id="s-profile"
                disabled={!isOwner}
                value={me.activeStudio.settings.defaultProfileId ?? ""}
                onChange={(e) => updateStudio.mutate({ settings: { defaultProfileId: e.target.value || null } })}
              >
                <option value="">None</option>
                {profiles?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </div>
            <Button type="submit" disabled={!isOwner || updateStudio.isPending}>Save studio</Button>
          </form>
        </section>
  );
}
