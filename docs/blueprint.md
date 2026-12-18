# DevDex Claude Code development blueprint

Dec 18, 2026 · @Josh

DevDex is built in seven phases, and every phase ends with a deployed, working app that passes its acceptance checks before the next phase starts. Hand Claude Code one phase at a time, pointing it at this blueprint and the phase’s milestone list in section 12.

## How to use this blueprint

1. Create the repo and copy sections 1, 9 and 12 into it as `CLAUDE.md`, `.claude/agents/`, `.claude/skills/` and `docs/milestones.md` (section 9 gives the exact files).
2. Start each Claude Code session with: “Read CLAUDE.md and docs/blueprint.md. Implement Phase N only. Stop when every Phase N acceptance check passes.”
3. Review and merge one pull request per phase. Do not start the next phase on a red build.

## Locked decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Delivery | Web app first, Tauri 2 desktop shell later | One codebase; desktop is packaging, not a rewrite |
| Framework | Next.js (App Router), TypeScript strict | Web UI and API routes in one project |
| Data access | Client calls versioned route handlers under `/api/v1` plus Supabase with row-level security | The desktop build cannot run Server Actions or server components, so core features must not depend on them |
| Database | Supabase Postgres, migrations in `supabase/migrations` | Single source of truth, tenant-aware from day one |
| Tenancy | User → Studio → Game, every row carries `studio_id` | SaaS-ready without a later redesign |
| Editor | Tiptap, stored as JSON, rendered per platform | One draft becomes Discord markdown, Reddit markdown, plain text for X |
| Jobs | Inngest, one function run per destination | Independent retries, one platform failing never blocks another |
| Credentials | Encrypted server-side (AES-256-GCM), never sent to the browser | Same safety on web and desktop |
| UI kit | Tailwind CSS + shadcn/ui, themed through CSS variables | Pokédex themes are just variable sets |
| Hosting | Vercel (app), Supabase cloud (data), Inngest cloud (jobs) | Free tiers cover a single studio |

## Scope of version 1

Version 1 ships multiple games with splash art, the rich text editor, media uploads, platform buttons, the queue with publish one, publish all, status tracking and retry, publishing profiles, dev log history, custom themes, connection management, and three adapters: Discord, custom webhooks and Reddit. Facebook, X and LinkedIn arrive as later adapters once their API access is approved.

## 1. Project folder structure

DevDex is one Next.js app with business logic in `src/server` and `src/core`, so the UI never imports secrets and the Tauri shell can wrap the same frontend later. Pin versions at setup; this blueprint was checked against [Next.js 16.5](https://nextjs.org/blog/next-16-5) (December 2026).

```text
devdex/
├─ CLAUDE.md                      # Rules Claude Code follows every session (section 9)
├─ .claude/
│  ├─ agents/                     # Subagents: db-architect, adapter-builder, ui-builder, reviewer
│  ├─ skills/                     # Skills: new-adapter, new-migration, phase-check
│  └─ settings.json               # Allowed commands, hooks (lint + typecheck on edit)
├─ docs/
│  ├─ blueprint.md                # Export of this document
│  ├─ milestones.md               # Section 12 checklists
│  └─ adapters/                   # One page per platform: limits, scopes, quirks
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/                 # 0001_... SQL files, applied in order
│  └─ seed.sql                    # Platforms, default theme, demo studio
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (app)/layout.tsx         # Device frame + navigation rail
│  │  ├─ (app)/page.tsx           # Pokédex screen
│  │  ├─ (app)/games/page.tsx     # Game Library (?id= for detail, no dynamic segments)
│  │  ├─ (app)/queue/page.tsx
│  │  ├─ (app)/history/page.tsx
│  │  ├─ (app)/media/page.tsx
│  │  ├─ (app)/connections/page.tsx
│  │  ├─ (app)/templates/page.tsx
│  │  ├─ (app)/settings/page.tsx
│  │  └─ api/
│  │     ├─ v1/…/route.api.ts      # Versioned REST handlers (excluded from desktop export)
│  │     ├─ oauth/[platform]/callback/route.api.ts
│  │     └─ inngest/route.api.ts   # Inngest serve endpoint
│  ├─ components/
│  │  ├─ ui/                      # shadcn/ui primitives (generated)
│  │  ├─ device/                  # DexFrame, DexScreen, DexButton, LedIndicator, DPad
│  │  ├─ games/  logs/  queue/  media/  connections/  templates/  settings/
│  │  └─ editor/                  # Tiptap editor + toolbar
│  ├─ core/                       # Pure TypeScript, no Next/React/Node imports
│  │  ├─ content/                 # Tiptap JSON → markdown, plain text, HTML
│  │  ├─ schemas/                 # Zod schemas shared by UI and API
│  │  └─ types.ts
│  ├─ server/                     # Server-only (import 'server-only')
│  │  ├─ db/                      # Supabase service client, generated types
│  │  ├─ auth/                    # requireUser(), requireStudioRole()
│  │  ├─ crypto/                  # AES-256-GCM encrypt/decrypt
│  │  ├─ adapters/                # discord/, webhook/, reddit/, x/, linkedin/, facebook/
│  │  ├─ publishing/              # enqueue, render, record results
│  │  └─ inngest/                 # client.ts + functions/
│  ├─ lib/
│  │  ├─ api-client.ts            # Typed fetch wrapper; base URL from NEXT_PUBLIC_API_URL
│  │  ├─ supabase-browser.ts
│  │  └─ platform.ts              # isDesktop(), openExternal(); the only browser/Tauri switch
│  ├─ hooks/                      # TanStack Query hooks: useGames, useDevLogs, useQueue
│  ├─ stores/                     # Zustand: active game, editor draft (UI state only)
│  ├─ themes/                     # Built-in theme token sets
│  └─ proxy.ts                    # Next 16 request proxy: session refresh, auth redirect
├─ tests/
│  ├─ unit/                       # Vitest
│  ├─ integration/                # Vitest against local Supabase
│  └─ e2e/                        # Playwright
├─ src-tauri/                     # Added in the desktop phase only
├─ .env.example
├─ next.config.ts
└─ package.json
```

### Rules that keep the desktop build possible

- Screens are client components that load data through TanStack Query hooks. No screen depends on a server component fetch or a Server Action.
- API handlers are named `route.api.ts`. The web build sets `pageExtensions` to include `api.ts`; the desktop build (`DEVDEX_TARGET=desktop`) leaves it out and sets `output: 'export'`, which [Tauri requires](https://v2.tauri.app/start/frontend/nextjs/).
- App screens use search params (`/games?id=…`), not dynamic route segments, so static export needs no `generateStaticParams`.
- `next/image` runs with `unoptimized` on desktop; artwork comes from Supabase Storage image transforms instead.
- Only `src/lib/platform.ts` may touch `window.__TAURI__` or browser-only APIs.

## 2. Database schema and SQL migrations

Every business row carries `studio_id`, and row-level security lets a user touch only rows of studios they belong to. Supabase’s `auth.users` holds accounts, so the blueprint’s `users` table becomes `profiles`. Two tables are added to your list: `studios`/`studio_members` for tenancy and `destinations` (a specific channel or subreddit inside a connection), plus `media_assets` as the single Media Library that `game_media` and `dev_log_media` point at.

| Table | Stores | Key columns |
| --- | --- | --- |
| profiles | One row per auth user | id (= auth.users.id), display\_name, active\_studio\_id |
| studios | Tenants | id, name, slug, owner\_id |
| studio\_members | Who belongs to a studio | studio\_id, user\_id, role (owner, editor, viewer) |
| games | Game profiles | studio\_id, title, tagline, description, status, splash\_asset\_id, accent\_color, sort\_order |
| media\_assets | Every uploaded file | studio\_id, storage\_path, mime\_type, bytes, width, height, alt\_text |
| game\_media | Artwork per game | game\_id, asset\_id, role (splash, logo, screenshot) |
| dev\_logs | Updates | studio\_id, game\_id, title, body\_json, body\_text, status (draft, queued, published, partial, failed), version\_tag, published\_at |
| dev\_log\_media | Attachments per log | dev\_log\_id, asset\_id, position |
| platforms | Supported adapters (seeded) | key (discord, webhook, reddit, x, linkedin, facebook), name, auth\_type, char\_limit, max\_images, enabled |
| connections | A connected account | studio\_id, platform\_key, display\_name, status, expires\_at |
| connection\_secrets | Encrypted credentials, server-only | connection\_id, ciphertext, iv, auth\_tag, key\_version |
| destinations | One postable target | studio\_id, connection\_id, label, target (JSON: channel, subreddit, flair) |
| publishing\_profiles | Named destination groups | studio\_id, name, game\_id (optional default) |
| publishing\_profile\_destinations | Many-to-many | profile\_id, destination\_id |
| publishing\_queue | One job per publish request | studio\_id, dev\_log\_id, status, scheduled\_for, requested\_by |
| publishing\_results | One row per destination per job | queue\_id, destination\_id, status, attempts, external\_id, external\_url, error\_code, error\_message |
| templates | Reusable formats | studio\_id, name, body\_json, default\_profile\_id |
| themes | UI themes | studio\_id (null = built-in), name, tokens (JSON) |

### Migration order

1. `0001_extensions_and_enums.sql`
2. `0002_tenancy.sql` (profiles, studios, studio\_members, helper functions, new-user trigger)
3. `0003_games_media.sql`
4. `0004_dev_logs.sql`
5. `0005_platforms_connections.sql`
6. `0006_publishing.sql`
7. `0007_templates_themes.sql`
8. `0008_rls_policies.sql`
9. `0009_storage_buckets.sql`

Claude Code writes one migration per change after Phase 1 and never edits an applied migration.

### Core SQL (migrations 0001 to 0004)

```sql
-- 0001_extensions_and_enums.sql
create extension if not exists pgcrypto;
create type studio_role as enum ('owner','editor','viewer');
create type game_status as enum ('concept','prototype','alpha','beta','early_access','released','paused');
create type dev_log_status as enum ('draft','queued','publishing','published','partial','failed');
create type job_status as enum ('pending','running','succeeded','partial','failed','cancelled');
create type result_status as enum ('pending','running','succeeded','failed','skipped');

-- 0002_tenancy.sql
create table studios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  owner_id uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table studio_members (
  studio_id uuid references studios(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role studio_role not null default 'editor',
  primary key (studio_id, user_id)
);
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  active_studio_id uuid references studios(id),
  created_at timestamptz not null default now()
);

create function is_studio_member(sid uuid, min_role studio_role default 'viewer')
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from studio_members m
    where m.studio_id = sid and m.user_id = auth.uid()
      and case min_role when 'viewer' then true
                        when 'editor' then m.role in ('owner','editor')
                        else m.role = 'owner' end
  );
$$;

-- New user: profile + personal studio + owner membership
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  insert into studios (name, slug, owner_id)
  values ('My Studio', 'studio-' || substr(new.id::text, 1, 8), new.id)
  returning id into sid;
  insert into studio_members (studio_id, user_id, role) values (sid, new.id, 'owner');
  insert into profiles (id, display_name, active_studio_id)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email), sid);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- 0003_games_media.sql
create table media_assets (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  storage_path text not null unique,       -- '{studio_id}/{uuid}.{ext}'
  mime_type text not null,
  bytes integer not null,
  width integer, height integer,
  alt_text text,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table games (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  title text not null,
  tagline text,
  description text,
  status game_status not null default 'prototype',
  splash_asset_id uuid references media_assets(id) on delete set null,
  accent_color text,
  dex_number integer,                       -- shown as #001 on the Pokédex screen
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, dex_number)
);
create table game_media (
  game_id uuid references games(id) on delete cascade,
  asset_id uuid references media_assets(id) on delete cascade,
  studio_id uuid not null references studios(id) on delete cascade,
  role text not null check (role in ('splash','logo','screenshot','other')),
  primary key (game_id, asset_id)
);

-- 0004_dev_logs.sql
create table dev_logs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  title text not null,
  body_json jsonb not null default '{}'::jsonb,   -- Tiptap document
  body_text text not null default '',             -- plain text for search and X
  status dev_log_status not null default 'draft',
  version_tag text,                               -- e.g. v0.4.2
  template_id uuid,
  author_id uuid references auth.users(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as
    (to_tsvector('english', coalesce(title,'') || ' ' || body_text)) stored
);
create index dev_logs_game_idx on dev_logs (game_id, created_at desc);
create index dev_logs_search_idx on dev_logs using gin (search);
create table dev_log_media (
  dev_log_id uuid references dev_logs(id) on delete cascade,
  asset_id uuid references media_assets(id) on delete cascade,
  studio_id uuid not null references studios(id) on delete cascade,
  position integer not null default 0,
  primary key (dev_log_id, asset_id)
);
```

### Connections and publishing (migrations 0005 and 0006)

```sql
-- 0005_platforms_connections.sql
create table platforms (
  key text primary key,                     -- 'discord','webhook','reddit','x','linkedin','facebook'
  name text not null,
  auth_type text not null check (auth_type in ('webhook_url','oauth2','api_key')),
  char_limit integer,
  max_images integer,
  supports_scheduling boolean not null default false,
  enabled boolean not null default true
);
create table connections (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  platform_key text not null references platforms(key),
  display_name text not null,
  account_handle text,
  status text not null default 'active' check (status in ('active','expired','revoked','error')),
  scopes text[],
  expires_at timestamptz,
  last_checked_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table connection_secrets (           -- no client policies: service role only
  connection_id uuid primary key references connections(id) on delete cascade,
  ciphertext bytea not null,
  iv bytea not null,
  auth_tag bytea not null,
  key_version smallint not null default 1,
  updated_at timestamptz not null default now()
);
create table destinations (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  connection_id uuid not null references connections(id) on delete cascade,
  label text not null,                      -- 'Hexbound Discord #devlog', 'r/IndieDev'
  target jsonb not null default '{}'::jsonb,
  enabled boolean not null default true
);

-- 0006_publishing.sql
create table publishing_profiles (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  name text not null,
  game_id uuid references games(id) on delete set null,
  created_at timestamptz not null default now()
);
create table publishing_profile_destinations (
  profile_id uuid references publishing_profiles(id) on delete cascade,
  destination_id uuid references destinations(id) on delete cascade,
  studio_id uuid not null references studios(id) on delete cascade,
  primary key (profile_id, destination_id)
);
create table publishing_queue (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  dev_log_id uuid not null references dev_logs(id) on delete cascade,
  status job_status not null default 'pending',
  scheduled_for timestamptz,               -- null = publish when triggered
  requested_by uuid references auth.users(id),
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create table publishing_results (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references studios(id) on delete cascade,
  queue_id uuid not null references publishing_queue(id) on delete cascade,
  destination_id uuid not null references destinations(id),
  status result_status not null default 'pending',
  attempts integer not null default 0,
  rendered_payload jsonb,                   -- exactly what was sent, secrets stripped
  external_id text,
  external_url text,
  error_code text,                          -- 'auth_expired','rate_limited','validation','platform_down','unknown'
  error_message text,
  last_attempt_at timestamptz,
  unique (queue_id, destination_id)
);
create index publishing_results_queue_idx on publishing_results (queue_id);
```

### Security and storage (migrations 0008 and 0009)

Every table with `studio_id` gets the same four policies. Viewers read; editors write; owners delete studios and manage members.

```sql
-- 0008_rls_policies.sql (repeat the block for each studio-scoped table)
alter table games enable row level security;
create policy games_select on games for select using (is_studio_member(studio_id));
create policy games_insert on games for insert with check (is_studio_member(studio_id, 'editor'));
create policy games_update on games for update using (is_studio_member(studio_id, 'editor'));
create policy games_delete on games for delete using (is_studio_member(studio_id, 'editor'));

alter table connection_secrets enable row level security;  -- and no policies at all
alter table platforms enable row level security;
create policy platforms_read on platforms for select using (true);

-- 0009_storage_buckets.sql
insert into storage.buckets (id, name, public) values ('media', 'media', false);
create policy media_read on storage.objects for select
  using (bucket_id = 'media' and is_studio_member(((storage.foldername(name))[1])::uuid));
create policy media_write on storage.objects for insert
  with check (bucket_id = 'media' and is_studio_member(((storage.foldername(name))[1])::uuid, 'editor'));
```

The `media` bucket stays private. The app serves images through signed URLs, and the publishing worker uploads files to each platform directly, so no platform ever needs a public Supabase link.

### Relationships that matter

- One game has many dev logs. One dev log has many media attachments.
- One connection has many destinations, and a destination belongs to many publishing profiles.
- Pressing Publish creates one `publishing_queue` row and one `publishing_results` row per chosen destination. Each result retries on its own.

## 3. UI component specifications

The app is a single device frame that never reloads: a navigation rail on the far left, the two-panel Pokédex body in the middle, and a status bar along the bottom. Every screen renders inside the same frame, so moving between screens feels like switching modes on one piece of hardware.

### Shell components (`src/components/device`)

| Component | Purpose | Key props and behaviour |
| --- | --- | --- |
| DexFrame | Outer device casing, hinge and screws | `variant: 'split' \| 'single'`; split on Pokédex screen, single on list screens |
| DexRail | Vertical navigation of the 8 screens | Icon buttons with tooltips; active screen lights its LED; keyboard 1 to 8 |
| DexScreen | Inset “glass” display with scanline overlay | `tone: 'primary' \| 'secondary'`; children scroll inside |
| DexButton | Physical-looking button | `kind: 'round' \| 'pill' \| 'big'`, `color`, `pressed`; 2 px press travel, optional click sound |
| LedIndicator | Status light | `state: 'idle' \| 'ok' \| 'busy' \| 'warn' \| 'error'`; busy pulses |
| DPad | Game switching | Left and right cycle games; up and down cycle logs; mirrors arrow keys |
| StatusBar | Bottom strip | Active studio, queue count, connection health LEDs, sync state |
| SpeakerGrille | Decorative | Hidden under 768 px width |

### Pokédex screen

| Panel | Component | Spec |
| --- | --- | --- |
| Left | GameSplash | 16:9 artwork from `splash_asset_id`, fallback is a pixel silhouette; tap to change art |
| Left | GameIdentity | `#001` dex number, title, tagline, status badge (`game_status` colours) |
| Left | GameDescription | 4-line clamp, expand on click |
| Left | GameSwitcher | DPad plus a carousel of game thumbnails; Ctrl+\[ and Ctrl+\] |
| Left | GameStats | Logs published, last update date, next scheduled post |
| Right | LogTitleInput | Single line, 120 characters, required to queue |
| Right | DevLogEditor | Tiptap: headings, bold, italic, lists, links, code, quote, image; autosaves draft every 2 s after typing stops |
| Right | AttachmentTray | Drag and drop or pick from Media Library; reorder by drag; shows per-platform limit warnings |
| Right | PlatformSelector | One DexButton per destination with platform icon; lit when selected; profile dropdown selects a group |
| Right | PlatformPreview | Tabs showing exactly how the post renders on each selected platform, with character counters |
| Right | QueueButton | Adds a job with `scheduled_for` optional (date picker) |
| Right | PublishButton | Big red round button; hold for 600 ms or confirm dialog; LED shows progress per destination |

### Other screens

| Screen | Main components | Must do |
| --- | --- | --- |
| Game Library | GameGrid, GameCard, GameForm sheet | Create, edit, archive, reorder, set splash art, set accent colour |
| Publishing Queue | QueueTable, JobRow, ResultChips, JobDrawer | Publish one, publish all pending, cancel, retry failed results, live status via Supabase Realtime |
| Dev Log History | HistoryFilters, LogTimeline, LogDetail | Filter by game, status, platform, date; full-text search; duplicate a log; open external links |
| Media Library | MediaGrid, UploadZone, AssetInspector | Upload up to 20 MB images, alt text, see where an asset is used, delete when unused |
| Connection Hub | PlatformCard, ConnectDialog, DestinationList | Connect, test, reconnect, disconnect; add destinations; health LED per connection |
| Templates | TemplateList, TemplateEditor | Create from blank or from a log; placeholders `{{game.title}}`, `{{version}}`, `{{date}}` |
| Settings | ThemePicker, ThemeEditor, PreferencesForm, StudioForm | Theme tokens, sounds on or off, default profile, notification e-mails, studio name |

### Shared rules

- Forms use react-hook-form with the Zod schemas from `src/core/schemas`, the same ones the API validates with.
- Every list has an empty state that tells the user the next action (“No games yet. Add your first game”).
- Every async action shows a busy LED and a toast on success or failure. Errors show the platform’s own message.
- Keyboard: Ctrl+S saves the draft, Ctrl+Enter queues, Ctrl+Shift+Enter publishes, `?` opens the shortcut sheet.
- Accessibility: all DexButtons are real `<button>` elements with labels; LED states also appear as text for screen readers; focus rings stay visible on every theme.

## 4. Pokédex visual design system

The look is a handheld field device: a glossy coloured casing, inset glass screens, chunky physical buttons and status LEDs. All of it is driven by CSS variables, so a theme is just a set of token values stored in the `themes` table.

Keep the device art original. Use no Pokémon logos, sprites, fonts or the trademarked name in the UI or marketing, especially if DevDex becomes a SaaS product; “Pokédex-inspired” stays an internal description.

### Design tokens

| Token | Default (“Field Red”) | Used for |
| --- | --- | --- |
| `--dex-casing` | `#C8102E` | Device body |
| `--dex-casing-shade` | `#8E0B20` | Bevels, hinge, shadow side |
| `--dex-casing-highlight` | `#F04A5E` | Top-edge gloss |
| `--dex-screen` | `#DDE8D6` | Primary glass display |
| `--dex-screen-ink` | `#1C2B1E` | Text on the display |
| `--dex-screen-dark` | `#0F1A14` | Secondary display (dark mode screens) |
| `--dex-bezel` | `#2B2B2B` | Screen surround |
| `--dex-button-primary` | `#1E88E5` | Round action buttons |
| `--dex-button-danger` | `#E53935` | Publish button |
| `--dex-led-ok` / `-busy` / `-warn` / `-error` | `#3DDC84` / `#4FC3F7` / `#FFC107` / `#FF5252` | Status lights |
| `--dex-radius-device` | `28px` | Casing corners |
| `--dex-radius-screen` | `12px` | Glass corners |
| `--dex-font-display` | Press Start 2P (Google Fonts, OFL) | Dex numbers, screen headers only |
| `--dex-font-ui` | Inter | All body text and editor content |
| `--dex-font-mono` | JetBrains Mono | Status bar, IDs, version tags |

Tailwind v4 reads these through `@theme` in `globals.css`, so classes like `bg-dex-casing` and `text-dex-screen-ink` work everywhere. shadcn/ui’s own variables (`--background`, `--primary`, and so on) map onto the dex tokens, so stock components inherit the theme.

### Built-in themes

| Theme | Casing | Screen | Mood |
| --- | --- | --- | --- |
| Field Red | Red | Pale green | Classic handheld |
| Midnight | Charcoal | Dark teal, green ink | Late-night dev sessions |
| Studio Spud | Warm brown and cream | Off-white | Loaded Spud Studios brand |
| Honeycomb | Amber and black | Pale yellow | Bee Busy |
| Arcane | Deep purple | Black, cyan ink | Hexbound / Orb Keeper |

A game’s `accent_color` tints the left display’s border and the GameSwitcher when that game is active, so each game feels distinct inside any theme.

### Materials and motion

- Casing: two-stop linear gradient from highlight to casing plus a 1 px inner highlight and a soft drop shadow.
- Screens: inset shadow, a 3% opacity scanline overlay, and a faint vignette. Scanlines turn off with `prefers-reduced-motion` or a setting.
- Buttons: 2 px translate and darker shade on press, 80 ms; the Publish button fills a ring while held.
- LEDs: busy pulses at 1.2 s; success flashes twice; error holds solid.
- Screen changes: 150 ms horizontal wipe on the display only; the casing never moves.
- Sounds (off by default): short click on button press, chime on publish success. Files under 20 KB, in `public/sfx`.

### Responsive behaviour

| Width | Layout |
| --- | --- |
| 1280 px and up | Split device, both panels side by side, rail visible |
| 768 to 1279 px | Split device, left panel narrows to 40%, grille hidden |
| Under 768 px | Device “folds”: left panel becomes a collapsible header, rail becomes a bottom bar |

Contrast: screen ink on screen colour must meet WCAG AA (4.5:1). The theme editor blocks saving a theme that fails.

## 5. Backend architecture

The browser and the desktop app only ever talk to the DevDex API and Supabase; publishing happens in Inngest background jobs that call the platform adapters. A closed laptop or a flaky connection never interrupts a publish.

*Diagram: Publishing runs in background jobs, never in the browser (DevDex runtime architecture · 6 parts)*

The API writes the queue rows and emits one event; Inngest fans it out per destination and writes each result back, and Realtime pushes the status LEDs to the client.

### Layers

| Layer | Lives in | Responsibility | May import |
| --- | --- | --- | --- |
| Route handlers | `src/app/api/v1` | Parse request, check auth and role, call a service, return JSON | services, core |
| Services | `src/server/*` | Business rules: games, logs, media, publishing, connections | db, adapters, crypto, core |
| Adapters | `src/server/adapters` | Talk to one platform each | core, crypto (through a credentials helper) |
| Jobs | `src/server/inngest/functions` | Long-running and retryable work | services, adapters |
| Core | `src/core` | Pure types, Zod schemas, content rendering | nothing app-specific |

### API surface (`/api/v1`)

| Method and path | Purpose |
| --- | --- |
| `GET/POST /games`, `PATCH/DELETE /games/:id` | Game CRUD (path params are fine in API routes; only screens avoid them) |
| `GET/POST /dev-logs`, `PATCH/DELETE /dev-logs/:id` | Draft CRUD, filters `game_id`, `status`, `q` |
| `POST /media/upload-url` | Returns a signed upload URL into `media/{studio_id}/` and creates the `media_assets` row |
| `GET/POST /connections`, `DELETE /connections/:id`, `POST /connections/:id/test` | Manage and verify connections |
| `GET /oauth/:platform/start`, `GET /oauth/:platform/callback` | OAuth flows (Reddit, X, LinkedIn, Facebook) |
| `GET/POST /destinations`, `GET/POST /publishing-profiles` | Targets and groups |
| `POST /publish` | Body: `dev_log_id`, `destination_ids` or `profile_id`, optional `scheduled_for`; creates queue + results, sends event |
| `POST /queue/:id/retry`, `POST /queue/:id/cancel`, `POST /queue/publish-all` | Queue actions |
| `GET/POST /templates`, `GET/POST /themes` | Templates and themes |
| `GET /health` | Used by the status bar and deploy checks |

Responses follow one shape: `{ data }` on success, `{ error: { code, message, details } }` on failure, with HTTP status codes that match. Simple reads (games list, history) may go straight to Supabase from the client because RLS protects them; anything touching credentials, publishing or multiple tables goes through the API.

### Request lifecycle

1. Client sends the Supabase access token as `Authorization: Bearer …` (cookies on web, header on desktop, both accepted).
2. `requireUser()` verifies the token with Supabase and loads the profile and active studio.
3. `requireStudioRole(studioId, 'editor')` checks membership.
4. The handler validates the body with the shared Zod schema.
5. Services run queries with a user-scoped Supabase client (RLS applies). Only the publishing worker and credential helpers use the service-role client.

## 6. Platform adapter architecture

Each platform is one folder under `src/server/adapters/<key>/` that implements the same interface and is registered in one map. If Reddit changes its API, only `adapters/reddit/` changes; the queue, UI and database never learn platform details.

```ts
// src/server/adapters/types.ts
export interface RenderedPost {
  title?: string;            // Reddit needs one, Discord uses it as an embed title
  body: string;              // already converted to the platform's format
  media: MediaRef[];         // ordered, already filtered to the platform's limits
  link?: string;
  meta?: Record<string, unknown>;
}

export interface PublishContext {
  credentials: DecryptedCredentials;   // never logged
  destination: { id: string; target: Record<string, unknown> };
  idempotencyKey: string;              // queueId:destinationId
  fetchMedia: (ref: MediaRef) => Promise<Blob>;
}

export type PublishOutcome =
  | { ok: true; externalId: string; externalUrl?: string }
  | { ok: false; code: 'auth_expired' | 'rate_limited' | 'validation' | 'platform_down' | 'unknown';
      message: string; retryAfterSeconds?: number; retryable: boolean };

export interface PlatformAdapter {
  key: PlatformKey;
  capabilities: { charLimit?: number; maxImages: number; maxImageBytes: number;
                  supportsTitle: boolean; supportsMarkdown: boolean; requiresMedia?: boolean };
  render(log: DevLogForPublish, game: GameSummary, target: unknown): RenderedPost;
  validate(post: RenderedPost, target: unknown): ValidationIssue[];   // shown in PlatformPreview
  publish(post: RenderedPost, ctx: PublishContext): Promise<PublishOutcome>;
  testConnection(ctx: Omit<PublishContext, 'idempotencyKey' | 'destination'>): Promise<{ ok: boolean; account?: string; message?: string }>;
  refreshCredentials?(creds: DecryptedCredentials): Promise<DecryptedCredentials>;
  oauth?: { authorizeUrl(state: string, redirectUri: string): string;
            exchangeCode(code: string, redirectUri: string): Promise<DecryptedCredentials> };
}

// src/server/adapters/registry.ts
export const adapters: Record<PlatformKey, PlatformAdapter> = { discord, webhook, reddit /*, x, linkedin, facebook */ };
```

### Rules for every adapter

- `render` and `validate` are pure functions, unit-tested with fixtures, and also run in the browser preview through a `/api/v1/preview` call.
- `publish` makes one attempt and classifies failures; retry timing lives in Inngest, not in the adapter.
- Map HTTP 401/403 to `auth_expired`, 429 to `rate_limited` with `retryAfterSeconds` from headers, 4xx to `validation` (not retryable), 5xx and network errors to `platform_down` (retryable).
- Pass `idempotencyKey` wherever the platform supports it, and check `publishing_results.external_id` before posting so a retry never double-posts.
- Each adapter ships a `docs/adapters/<key>.md` page with limits, scopes and a sample payload, plus a `tests/fixtures/<key>/` folder of recorded responses.

### Platform plan

| Platform | Version | Auth | Content format | Access notes |
| --- | --- | --- | --- | --- |
| Discord | V1 | Channel webhook URL | Markdown, 2,000-character content plus embeds and file uploads | No app review; best first adapter. Check the server’s current upload size limit |
| Custom webhook | V1 | URL + optional HMAC signing secret | JSON: title, markdown, HTML, text, media URLs (signed, 24 h), game | Lets Josh pipe into Zapier, Make, Slack or a studio site |
| Reddit | V1, after approval | OAuth 2 authorization code | Markdown self-post or image post; subreddit and flair per destination | New apps must register and be approved under Reddit’s Responsible Builder Policy before real use ([overview](https://www.activepieces.com/blog/reddit-api-access-in-2026-how-to-get-started)); 100 requests/min per client; tokens last 1 hour, use refresh tokens |
| X | Later | OAuth 2 with PKCE | Plain text, 280 characters (thread if longer), up to 4 images | Pay-per-use: about $0.015 per post created ([X pricing](https://docs.x.com/x-api/getting-started/pricing)) |
| LinkedIn | Later | OAuth 2 | Plain text with line breaks, images | Personal posting uses the self-serve Share on LinkedIn product; company pages need Community Management API approval. Verify current terms before building |
| Facebook | Later | Meta OAuth, Page access token | Plain text, images, link | Posting to a Page needs Meta app review for page-management permissions. Verify current terms before building |

Apply for Reddit API access during Phase 1, since approval can take a while and Phase 5 depends on it. If approval is still pending, ship Discord and webhooks first and keep the Reddit adapter behind `platforms.enabled = false`.

### Content rendering

`src/core/content` converts the Tiptap JSON once per format: `toMarkdown` (Discord, Reddit), `toPlainText` (X, LinkedIn, Facebook) and `toHtml` (webhooks). Adapters call these, then trim with a word-boundary truncator that appends the dev log’s public link when text is cut. Templates resolve their placeholders before rendering.

## 7. API authentication and credential security

Platform credentials are encrypted with AES-256-GCM before they reach the database, stored in a table the browser cannot read, and decrypted only inside the publishing worker. A leaked Supabase anon key or a compromised browser session still cannot reveal a Discord webhook or Reddit token.

### User authentication

- Supabase Auth with e-mail magic link plus Discord and GitHub OAuth sign-in (Discord login fits the audience). Turn on leaked-password protection if passwords are enabled.
- Web: `@supabase/ssr` cookie session, refreshed in `src/proxy.ts`. Desktop: the same Supabase client stores the session through the Tauri store plugin; the API accepts a Bearer token.
- Desktop sign-in opens the system browser with `openExternal()` and returns through a `devdex://auth/callback` deep link (PKCE flow).
- Roles come from `studio_members`. Every handler calls `requireStudioRole`; RLS backs it up at the database.

### Credential storage

```ts
// src/server/crypto/secrets.ts (server-only)
// Key: 32 random bytes, base64, in env DEVDEX_ENC_KEY_V1. Rotation adds _V2 and re-encrypts.
encryptSecret(plain: object): { ciphertext, iv, authTag, keyVersion }   // random 12-byte IV per write
decryptSecret(row): object                                               // throws on tampering
```

| Rule | How it is enforced |
| --- | --- |
| Secrets never reach the browser | `connection_secrets` has RLS on and no policies; only the service-role client reads it, and that client lives in `src/server/db/service.ts` behind `import 'server-only'` |
| Secrets never reach logs | A `redact()` helper wraps adapter errors; Sentry `beforeSend` strips `Authorization`, `token`, `webhook` fields |
| Webhook URLs are secrets | Discord and custom webhook URLs are stored encrypted; the UI shows only `…/abcd` |
| OAuth is tamper-proof | `state` is a signed, 10-minute token bound to user and studio; PKCE wherever the platform supports it |
| Tokens stay fresh | Inngest cron `connections.refresh` runs every 30 minutes, refreshes tokens expiring within 1 hour, sets `status = 'expired'` on failure and lights the Connection Hub LED |
| Outbound calls are safe | Custom webhook URLs must be HTTPS and must not resolve to private IP ranges (SSRF guard) |
| Inngest endpoint is protected | `INNGEST_SIGNING_KEY` verifies every call to `/api/inngest` |
| Custom webhooks are verifiable | Each payload carries `X-DevDex-Signature: sha256=…` (HMAC with the destination’s secret) and `X-DevDex-Timestamp` |

### Environment variables

| Variable | Where | Secret |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client and server | No (RLS protects data) |
| `NEXT_PUBLIC_API_URL` | Client | No; desktop points it at the production domain |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes |
| `DEVDEX_ENC_KEY_V1` | Server only | Yes |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` | Server only | Yes |
| `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` (later `X_*`, `LINKEDIN_*`, `META_*`) | Server only | Yes |
| `OAUTH_STATE_SECRET` | Server only | Yes |

`.env.local` stays out of git; `.env.example` lists every name with blank values. Claude Code must never print, commit or paste a real value.

### Other protections

- Rate limiting on `/publish` and `/connections/*/test`: 30 requests per minute per user (Upstash or a Postgres counter).
- Uploads: images only (PNG, JPEG, GIF, WebP), 20 MB cap, MIME sniffed on the server, EXIF stripped before publishing.
- Security headers set in `next.config.ts`: strict CSP, `frame-ancestors 'none'`, HSTS, `Referrer-Policy: strict-origin-when-cross-origin`.
- Audit log: `publishing_results.rendered_payload` records what was sent, minus secrets, so every public post is traceable.

## 8. Publishing queue and job processing

One publish request becomes one queue job and one independent Inngest run per destination, so Discord can succeed while Reddit retries. The job’s final status is computed from its results: all succeeded → `succeeded`, some → `partial`, none → `failed`.

### Flow

1. **Enqueue** (`POST /publish`): validate the log against every chosen adapter; refuse if any destination has blocking issues. Insert `publishing_queue` (status `pending`, `idempotency_key` = hash of log id + destination ids + minute) and one `publishing_results` row per destination. Set the log to `queued`.
2. **Trigger**: if `scheduled_for` is empty, send `devdex/publish.requested` now. If scheduled, send it with Inngest’s `ts` so it fires at that time. Add to Queue without publishing leaves the job `pending` with no event until the user presses Publish or Publish All.
3. **Fan out** (`publishDevLog` function): mark job `running`, load results still `pending` or `failed`, and send one `devdex/publish.destination` event each.
4. **Publish one** (`publishToDestination` function): load and decrypt credentials, render, publish, write the result.
5. **Finalize** (`finalizeJob` function, triggered by each destination finishing): when no result is `pending` or `running`, set job and dev log status and `published_at`.
6. **Notify**: Realtime updates the LEDs live; an optional e-mail goes out on `failed` or `partial`.

```ts
// src/server/inngest/functions/publish-to-destination.ts
export const publishToDestination = inngest.createFunction(
  {
    id: 'publish-to-destination',
    retries: 5,                                        // exponential backoff by Inngest
    concurrency: [{ key: 'event.data.platformKey', limit: 2 }],  // be gentle with each platform
    throttle: { key: 'event.data.connectionId', limit: 10, period: '1m' },
  },
  { event: 'devdex/publish.destination' },
  async ({ event, step, attempt }) => {
    const { resultId } = event.data;
    const ctx = await step.run('load', () => loadPublishContext(resultId));   // skips if already succeeded
    if (ctx.alreadyPublished) return { skipped: true };
    const post = await step.run('render', () => renderFor(ctx));
    const outcome = await step.run('publish', () => adapters[ctx.platformKey].publish(post, ctx.publishCtx));
    await step.run('record', () => recordOutcome(resultId, outcome, attempt));
    if (!outcome.ok && outcome.retryable) {
      throw new RetryAfterError(outcome.message, (outcome.retryAfterSeconds ?? 30) * 1000);
    }
    if (!outcome.ok) throw new NonRetriableError(outcome.message);
    await step.sendEvent('done', { name: 'devdex/publish.destination.finished', data: { queueId: ctx.queueId } });
  },
);
```

### Status rules

| Situation | Result status | What happens next |
| --- | --- | --- |
| Platform accepted the post | `succeeded` | Store `external_id` and `external_url`; never post again for this result |
| 429 or 5xx or network error | `failed` (retryable) | Inngest retries up to 5 times with backoff, honouring `Retry-After` |
| 401/403 | `failed`, code `auth_expired` | No auto retry; connection marked `expired`; user reconnects, then presses Retry |
| Validation error | `failed`, code `validation` | No auto retry; user edits the log, then retries |
| User cancels a pending job | `skipped` | Job becomes `cancelled`; already-published results stay |
| Retry pressed | back to `pending` | Only failed results are resent; succeeded ones are untouched |

### Queue screen actions

- **Publish**: sends `publish.requested` for one pending job.
- **Publish all**: sends one event per pending, unscheduled job in the active studio, oldest first.
- **Retry**: `POST /queue/:id/retry` resets failed results to `pending` and sends the event again.
- **Cancel**: allowed while any result is `pending`; scheduled Inngest runs check job status first and exit if cancelled.

### Local development

Run `npx inngest-cli@latest dev` beside `npm run dev`. The Inngest dev server at `http://localhost:8288` shows every run, step, retry and payload, which is the main tool for debugging publishing.

## 9. Claude Code agents, skills and automation

Claude Code gets one `CLAUDE.md` with the non-negotiable rules, four focused subagents, three skills for repeated jobs, a hook that type-checks after every edit, and a CI workflow that blocks merging a red build.

### CLAUDE.md (repo root)

```markdown
# DevDex
Pokédex-style dev log manager and multi-platform publisher. Full spec: docs/blueprint.md.
Current phase and acceptance checks: docs/milestones.md. Work on ONE phase at a time.

## Commands
- npm run dev            # Next.js on :3000
- npx inngest-cli@latest dev   # Inngest dev server on :8288
- npx supabase start     # local Postgres, Auth, Storage (needs Docker Desktop)
- npm run typecheck && npm run lint && npm test   # must pass before every commit
- npm run test:e2e       # Playwright
- npm run db:types       # regenerate src/server/db/types.ts after a migration

## Non-negotiable rules
1. Screens are client components using hooks in src/hooks. No Server Actions, no server-component data fetching.
2. API handlers live in src/app/api/**/route.api.ts and return { data } or { error: { code, message } }.
3. Every table has studio_id and RLS. New table = new migration + policies + types regenerated.
4. Never edit an applied migration. Add a new numbered file.
5. Secrets only in src/server; never log, print, or commit them. Only service.ts uses the service-role key.
6. Platform code only in src/server/adapters/<key>. Nothing outside it may branch on platform key.
7. Shared validation = Zod schemas in src/core/schemas, used by forms and handlers.
8. Use design tokens (bg-dex-*), never hard-coded colours.
9. Only src/lib/platform.ts touches window.__TAURI__ or browser-only APIs.
10. Write tests with the feature. A phase is done only when docs/milestones.md checks pass.

## Style
TypeScript strict, no any. Named exports. Files under 300 lines. Conventional commits.
```

### Subagents (`.claude/agents/*.md`)

| File | Use it for | Tools | Core instruction |
| --- | --- | --- | --- |
| `db-architect.md` | Migrations, RLS, indexes, generated types | Read, Edit, Write, Bash | Write a new migration, add RLS for every new table, run `supabase db reset` and the RLS tests, regenerate types |
| `adapter-builder.md` | New or changed platform adapters | Read, Edit, Write, Bash, WebFetch | Read the platform’s current API docs first, implement `PlatformAdapter`, add fixtures, tests and `docs/adapters/<key>.md` |
| `ui-builder.md` | Screens and device components | Read, Edit, Write, Bash | Follow sections 3 and 4, use tokens and shadcn/ui, add keyboard support and empty states, add a Playwright test |
| `reviewer.md` | Review before each phase PR | Read, Grep, Glob, Bash | Check the ten rules, look for leaked secrets, missing RLS, untested adapters; report findings, change nothing |

Example frontmatter:

```markdown
---
name: adapter-builder
description: Builds or updates a DevDex platform adapter under src/server/adapters. Use for any Discord, webhook, Reddit, X, LinkedIn or Facebook work.
tools: Read, Edit, Write, Bash, WebFetch, Grep, Glob
---
You build one adapter at a time against src/server/adapters/types.ts ...
```

### Skills (`.claude/skills/<name>/SKILL.md`)

| Skill | Triggers on | Steps it encodes |
| --- | --- | --- |
| `new-adapter` | “add the X adapter”, “support LinkedIn” | Scaffold folder from a template, seed `platforms` row, add to registry, OAuth routes if needed, fixtures, tests, docs page, Connection Hub card |
| `new-migration` | “add a column”, “new table” | Next migration number, SQL with `studio_id` + RLS, `db reset`, `db:types`, RLS test |
| `phase-check` | “is phase N done?”, end of each phase | Run typecheck, lint, unit, integration, e2e; tick `docs/milestones.md`; list what still fails |

### Hooks and settings (`.claude/settings.json`)

```json
{
  "permissions": {
    "allow": ["Bash(npm run *)", "Bash(npx supabase *)", "Bash(npx inngest-cli*)", "Bash(git status)", "Bash(git diff*)"],
    "deny": ["Read(.env.local)", "Bash(npx supabase db push*)", "Bash(vercel --prod*)"]
  },
  "hooks": {
    "PostToolUse": [
      { "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "npm run typecheck --silent" }] }
    ]
  }
}
```

Pushing migrations to production and production deploys stay manual, so Claude Code can build freely without touching live data.

### Continuous integration (`.github/workflows/ci.yml`)

On every pull request: install, `typecheck`, `lint`, unit tests, start local Supabase, apply migrations, integration tests, build, Playwright against the built app. Vercel adds a preview deployment per PR. Merge to `main` only when CI is green.

### Optional MCP servers

- Supabase MCP, scoped read-only to the development project, to inspect schemas and logs.
- Playwright MCP, so Claude Code can open the running app and check the Pokédex UI visually.

### Prompt to start each phase

> Read CLAUDE.md, docs/blueprint.md and the Phase N section of docs/milestones.md. Plan the work as a checklist, then implement Phase N only, using the subagents where they fit. Commit in small conventional commits. Finish by running the phase-check skill and opening a PR titled “Phase N: \<name>”.

## 10. Installation on Windows 11

Setup takes about an hour: install five tools with winget, create the cloud accounts, then let Claude Code scaffold the project. Run the commands in Windows Terminal (PowerShell) as your normal user unless a step says otherwise.

### Step 1: Install tools

```powershell
# Windows Subsystem for Linux (needed by Docker Desktop). Run as Administrator, then restart.
wsl --install

# Developer tools
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Git.Git
winget install -e --id GitHub.cli
winget install -e --id Docker.DockerDesktop
winget install -e --id Microsoft.VisualStudioCode

# Claude Code (native Windows installer)
irm https://claude.ai/install.ps1 | iex
```

After installing, open a new terminal and check: `node -v` (LTS, 22 or newer), `git --version`, `gh --version`, `docker version`, `claude --version`. Start Docker Desktop once and enable “Use the WSL 2 based engine”.

### Step 2: Create accounts

| Service | What to create | What to copy into `.env.local` |
| --- | --- | --- |
| GitHub | Private repo `devdex` under Loaded Spud Studios | (none) |
| Supabase | Two projects: `devdex-dev` and `devdex-prod` | URL, anon key, service-role key |
| Vercel | Import the GitHub repo (do this in Phase 1, step 7) | (set in Vercel dashboard) |
| Inngest | App `devdex` | Event key, signing key (production only) |
| Discord | A private test server with a `#devlog-test` channel webhook | Paste into the app, not into env |
| Reddit | Developer app (web app type), redirect `http://localhost:3000/api/oauth/reddit/callback`, then apply for API access | Client ID and secret, once approved |

### Step 3: Scaffold with Claude Code

```powershell
mkdir C:\dev; cd C:\dev
gh repo clone loadedspudstudios/devdex; cd devdex
# Copy docs/blueprint.md (export of this doc) into the repo first, then:
claude
```

First prompt: “Read docs/blueprint.md. Do Phase 1 setup: scaffold Next.js with TypeScript, Tailwind and the App Router in this folder, add shadcn/ui, Supabase, TanStack Query, Zustand, Zod, Tiptap, Vitest and Playwright, create CLAUDE.md, .claude/ and docs/milestones.md from sections 9 and 12, then stop and show me the folder tree.”

### Step 4: Run locally

```powershell
npx supabase start          # first run downloads Docker images (several minutes)
npx supabase db reset       # applies migrations and seed.sql
Copy-Item .env.example .env.local   # fill with the values `supabase start` printed
npm run dev                 # http://localhost:3000
npx inngest-cli@latest dev  # second terminal, http://localhost:8288
```

Generate the encryption key once with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` and store it in `.env.local` and later in Vercel. Use a different key for production.

### Windows gotchas

- Keep the repo on the Windows drive (`C:\dev`), not inside OneDrive, so file watching and long paths work.
- Enable long paths once (Administrator): `git config --system core.longpaths true`.
- If `supabase start` fails, make sure Docker Desktop is running and has at least 4 GB of memory.
- Set Git to keep LF endings for SQL and scripts: add a `.gitattributes` with `* text=auto eol=lf`.

### Later: desktop build prerequisites

Tauri 2 on Windows needs Rust (`winget install -e --id Rustlang.Rustup`), the Visual Studio C++ Build Tools (“Desktop development with C++”) and WebView2, which Windows 11 already includes.

## 11. Deployment

Production is Vercel for the app and API, Supabase `devdex-prod` for data, and Inngest Cloud for jobs. Every pull request gets a Vercel preview pointed at `devdex-dev`; only merges to `main` reach production.

### Environments

| Environment | App | Database | Jobs | Trigger |
| --- | --- | --- | --- | --- |
| Local | `localhost:3000` | Supabase local (Docker) | Inngest dev server | `npm run dev` |
| Preview | Vercel preview URL per PR | `devdex-dev` | Inngest branch environment | Push to a PR |
| Production | `devdex.app` (or your domain) | `devdex-prod` | Inngest production | Merge to `main` |

### First production deploy (end of Phase 1)

1. In Vercel, import the GitHub repo; framework preset Next.js; Node LTS.
2. Add every server variable from section 7 for Production and Preview separately (production uses `devdex-prod` keys and its own `DEVDEX_ENC_KEY_V1`).
3. Install the Inngest Vercel integration, which sets the event and signing keys and syncs `/api/inngest` on each deploy.
4. Link and push the database: `npx supabase link --project-ref <prod-ref>` then `npx supabase db push`. Run the seed for `platforms` only.
5. In Supabase Auth settings, set the Site URL to the production domain and add redirect URLs for production, `http://localhost:3000/**` and the Vercel preview pattern.
6. Update each OAuth app (Reddit, later X, LinkedIn, Meta) with the production callback `https://<domain>/api/oauth/<platform>/callback`.
7. Deploy, open `/api/v1/health`, sign in, create a game, publish a test log to the Discord test channel.

### Releasing after that

- Database changes ship first: `npx supabase db push` against production, then merge the code. Migrations must be backward compatible with the running code (add columns before using them; drop only in a later release).
- Rollback: Vercel “Instant Rollback” to the previous deployment. Database rollbacks are forward fixes (a new migration), never edits.
- Backups: Supabase daily backups on the paid plan; before Phase 5 goes live, consider the Pro plan for point-in-time recovery.
- Monitoring: Vercel logs and Speed Insights, Sentry for front and back end errors, Inngest dashboard alerts on failed runs.

### Desktop packaging (after Phase 7)

1. `npm run build:desktop` sets `DEVDEX_TARGET=desktop` to produce the static export in `out/`, with `NEXT_PUBLIC_API_URL` pointing at production.
2. `npm create tauri-app` integration: `src-tauri/tauri.conf.json` uses `frontendDist: "../out"` and `devUrl: "http://localhost:3000"`, as in the [Tauri Next.js guide](https://v2.tauri.app/start/frontend/nextjs/).
3. Add plugins: deep-link (`devdex://` for sign-in), store (session), opener (external links), updater (auto updates from GitHub Releases).
4. Allow the production API origin and Supabase URL in the Tauri capability and CSP config.
5. `npx tauri build` produces an MSI and NSIS installer. Sign the installer with a code-signing certificate so Windows SmartScreen does not warn users.
6. A GitHub Actions workflow on tags `v*` builds the installers and attaches them to a GitHub Release, which the updater reads.

## 12. Testing and development milestones

A phase is done when its acceptance checks pass in CI and on the deployed preview, not when the code is written. Each phase lists what Claude Code builds and the checks you tick before starting the next one.

*Diagram: Each phase ends with a working, deployed app (DevDex build roadmap · 7 phases plus desktop)*

Phase 7 is the V1 release; the desktop build follows once V1 is stable.

### Testing strategy

| Layer | Tool | What it covers | Target |
| --- | --- | --- | --- |
| Unit | Vitest | Content rendering, adapter `render`/`validate`, error mapping, crypto, Zod schemas | Every adapter and `src/core` file; 80% line coverage on `src/core` and `src/server/adapters` |
| Integration | Vitest + local Supabase | RLS (user A cannot read studio B), API handlers, queue state transitions | Every table and every `/api/v1` route |
| Adapter contract | Vitest + MSW | Each adapter against recorded fixtures: success, 401, 429, 5xx, validation | All five outcome types per adapter |
| Job | Inngest test engine | Fan-out, retry, partial success, cancel, scheduled run | The six status rules in section 8 |
| End to end | Playwright | Sign in, create game, write log, queue, publish to a mock webhook, retry | One happy path per screen plus the full publish flow |
| Visual | Playwright screenshots | Pokédex screen in 3 widths and 5 themes | Run before each phase PR |
| Live smoke | Manual | Real post to your private Discord test channel and a test subreddit | Before enabling each adapter in production |

### Phase 1: Foundation

Builds: scaffold, CLAUDE.md and .claude files, migrations 0001 to 0009, seed, Supabase Auth (magic link + Discord), `proxy.ts`, DexFrame with rail and all 8 screens as placeholders, Pokédex screen layout with static content, Field Red theme tokens, CI workflow, first Vercel deploy.

- [ ] Sign up creates a profile, a studio and an owner membership
- [ ] RLS test proves a second user cannot see the first user’s rows
- [ ] All 8 screens reachable from the rail and with keys 1 to 8
- [ ] Production URL loads the Pokédex frame after sign-in
- [ ] Reddit API access application submitted

### Phase 2: Game management

Builds: games API and hooks, Game Library grid, create/edit sheet, splash upload to Storage with signed URLs, Media Library basics, GameSwitcher with DPad and shortcuts, dex numbers, accent colour.

- [ ] Create Hexbound, Orb Keeper and Bee Busy with splash art
- [ ] Switching games on the Pokédex updates the left display in under 200 ms
- [ ] Archive and reorder survive a page reload
- [ ] Uploads over 20 MB or non-images are refused with a clear message

### Phase 3: Development logs

Builds: Tiptap editor with toolbar, autosave drafts, attachments from upload or Media Library, `src/core/content` renderers, platform buttons (selection only), templates CRUD, Dev Log History with search and filters.

- [ ] A draft with images survives closing the tab and reopening it
- [ ] Markdown and plain-text renderers pass fixture tests (headings, lists, links, code)
- [ ] History search finds a log by a word in its body
- [ ] A template fills `{{game.title}}` and `{{version}}` correctly

### Phase 4: Publishing engine

Builds: connections and destinations (Discord webhook only), credential encryption, publishing profiles, `/publish`, Inngest functions, queue screen with publish one, publish all, retry and cancel, Realtime LEDs, PlatformPreview.

- [ ] A real log posts to the Discord test channel with its images
- [ ] Killing the network mid-publish leads to an automatic retry and one post, not two
- [ ] A bad webhook URL shows `failed` with Discord’s message, and Retry works after fixing it
- [ ] No secret appears in browser network responses, logs or Sentry (checked by a test)

### Phase 5: Integrations

Builds: custom webhook adapter with HMAC signing, Reddit adapter with OAuth, token refresh cron, Connection Hub health checks, adapter docs pages. X, LinkedIn and Facebook follow with the `new-adapter` skill once access is approved.

- [ ] One publish reaches Discord, a webhook receiver and a test subreddit, each tracked separately
- [ ] Webhook receiver verifies the signature using the documented header
- [ ] An expired Reddit token refreshes without user action; a revoked one shows Reconnect

### Phase 6: Customization

Builds: Theme Picker with the 5 built-in themes, Theme Editor with live preview and contrast check, preferences (sounds, default profile, scanlines), notification e-mails on failed publishes, studio settings.

- [ ] A custom theme saves, applies instantly and persists across devices
- [ ] The editor refuses a theme whose screen text fails 4.5:1 contrast
- [ ] A failed publish sends one e-mail when notifications are on

### Phase 7: Polish and V1 release

Builds: responsive fold layout, animations and sounds, empty and error states everywhere, rate limiting, security headers, security review with the reviewer subagent, accessibility pass, production monitoring.

- [ ] Lighthouse accessibility score of 90 or more on every screen
- [ ] Pokédex screen usable at 375 px width
- [ ] Reviewer subagent reports no open high-severity findings
- [ ] A week of real dev logs published from DevDex without manual fixes

### Phase 8: Desktop (after V1)

Builds: `build:desktop` static export, `src-tauri`, deep-link sign-in, updater, signed Windows installer via GitHub Actions.

- [ ] Installer runs on a clean Windows 11 machine without SmartScreen warnings
- [ ] Desktop and web show the same games, logs and queue for the same account
- [ ] Publishing from desktop goes through the same API and jobs as the web

## Sources

- [Next.js 16.5 release notes](https://nextjs.org/blog/next-16-5)
- [Tauri 2: Next.js frontend setup](https://v2.tauri.app/start/frontend/nextjs/)
- [X API pricing](https://docs.x.com/x-api/getting-started/pricing)
- [Reddit API access in 2026 (overview)](https://www.activepieces.com/blog/reddit-api-access-in-2026-how-to-get-started)
