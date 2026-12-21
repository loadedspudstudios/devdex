# DevDex

A handheld-scanner-styled dev log manager and multi-platform publisher for indie game studios. Write a dev log once, preview it per platform, and publish to Discord, custom webhooks and Reddit (X, LinkedIn and Facebook later) with per-destination status, retries and history.

Stack: Next.js 16 (App Router), TypeScript, Tailwind v4, Supabase (Postgres, Auth, Storage, Realtime), Inngest, Tiptap, TanStack Query, Zustand, Zod. Desktop (Tauri) later from the same code.

- Spec: [docs/blueprint.md](docs/blueprint.md)
- Phase checks: [docs/milestones.md](docs/milestones.md)
- Adapters: [docs/adapters](docs/adapters)
- Rules for Claude Code: [CLAUDE.md](CLAUDE.md)

## Run locally (Windows 11, macOS or Linux)
Needs Node 22+, Docker Desktop and Git.

```bash
npm install
npm run db:start                 # first run downloads Docker images
npm run db:reset                 # applies migrations and seed.sql
cp .env.example .env.local       # PowerShell: Copy-Item .env.example .env.local
# Fill .env.local: Supabase URL and keys from `npx supabase status -o env`,
# NEXT_PUBLIC_APP_URL=http://localhost:3000, INNGEST_DEV=1, and generate
# DEVDEX_ENC_KEY_V1 and OAUTH_STATE_SECRET (commands are in .env.example).
npm run inngest                  # terminal 2: Inngest dev server on :8288
npm run dev                      # http://localhost:3000
```

Sign in with a magic link. Local e-mails land in Mailpit at http://localhost:54324.

## Tests
```bash
npm run typecheck && npm run lint
npm test                         # unit (Vitest + MSW)
npm run test:coverage            # unit with the 80% coverage gate
npm run test:integration         # RLS and queue, needs local Supabase
npm run test:e2e                 # Playwright: publish flow, all screens, uploads, axe
```

## Layout
```
src/app          screens (client components) and API routes (route.api.ts under /api/v1)
src/core         pure code: types, Zod schemas, content renderers, theme contrast
src/server       auth, services, crypto, adapters, publishing, Inngest functions
src/components   device shell (DexFrame, DexScreen, DPad…), editor, forms
src/hooks        TanStack Query hooks; src/lib/platform.ts is the only browser/Tauri bridge
supabase         migrations 0001–0011 and seed.sql
tests            unit, integration, e2e
```

## Deploys
Pushing migrations (`supabase db push`) and production deploys are manual. See section 11 of the blueprint.
