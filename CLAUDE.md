# DevDex
Pokédex-style dev log manager and multi-platform publisher. Full spec: docs/blueprint.md.
Current phase and acceptance checks: docs/milestones.md. Work on ONE phase at a time.

@AGENTS.md

## Commands
- npm run dev                 # Next.js on :3000
- npm run inngest             # Inngest dev server on :8288
- npm run db:start            # local Postgres, Auth, Storage (needs Docker Desktop)
- npm run db:reset            # re-apply migrations and seed.sql
- npm run typecheck && npm run lint && npm test   # must pass before every commit
- npm run test:integration    # RLS and queue tests against local Supabase
- npm run test:e2e            # Playwright (starts the app and the Inngest dev server)
- npm run db:types            # regenerate src/server/db/types.ts after a migration
- npm run build:desktop       # static export for Tauri (no API routes, no proxy). It also overwrites .next: run npm run build again before npm run start

## Non-negotiable rules
1. Screens are client components using hooks in src/hooks. No Server Actions, no server-component data fetching.
2. API handlers live in src/app/api/**/route.api.ts and return { data } or { error: { code, message } }.
3. Every table has studio_id and RLS. New table = new migration + policies + types regenerated.
4. Never edit an applied migration. Add a new numbered file.
5. Secrets only in src/server; never log, print, or commit them. Only src/server/db/service.ts uses the service-role key.
6. Platform code only in src/server/adapters/<key>. Nothing outside it may branch on platform key.
7. Shared validation = Zod schemas in src/core/schemas, used by forms and handlers.
8. Use design tokens (bg-dex-*), never hard-coded colours.
9. Only src/lib/platform.ts touches window.__TAURI__ or browser-only APIs.
10. Write tests with the feature. A phase is done only when docs/milestones.md checks pass.

## Things that differ from the blueprint text
- The Next.js proxy lives at src/proxy.api.ts (not proxy.ts) so the desktop export, which drops the `api.ts` extension, excludes it.
- Inngest retries are a per-attempt step loop inside publish-to-destination (publish-N / record-N steps with step.sleep backoff), not RetryAfterError. A memoized failed step would otherwise never re-run.
- Webhook URLs may be http in the schema; src/server/net/safe-url.ts enforces https and public addresses at send time. DEVDEX_ALLOW_LOCAL_WEBHOOKS=1 allows localhost for e2e tests and is ignored in production.
- No Pokémon names, logos, sprites or fonts anywhere in the UI. Device art is original.

## Style
TypeScript strict, no any. Named exports. Files under 300 lines. Conventional commits.
