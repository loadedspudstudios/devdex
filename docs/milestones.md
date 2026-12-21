# DevDex milestones

A phase is done when its acceptance checks pass in CI and on the deployed preview. `[x]` means proven by an automated test or local run in this repo; `[ ]` needs a deployed environment, a real account or Josh.

The first build (December 2026) implemented Phases 1 to 7 in code. What is left is mostly accounts, deploys and live smoke tests.

## Phase 1: Foundation
- [x] Sign up creates a profile, a studio and an owner membership (`tests/integration/rls.test.ts`)
- [x] RLS test proves a second user cannot see the first user's rows (`tests/integration/rls.test.ts`)
- [x] All 8 screens reachable from the rail and with keys 1 to 8 (`tests/e2e/publish-flow.spec.ts`)
- [ ] Production URL loads the Pokédex frame after sign-in (needs Supabase prod project and Vercel)
- [ ] Reddit API access application submitted (Josh)

## Phase 2: Game management
- [ ] Create Hexbound, Orb Keeper and Bee Busy with splash art (manual, on the preview)
- [ ] Switching games on the Pokédex updates the left display in under 200 ms (manual check; data is cached per game)
- [ ] Archive and reorder survive a page reload (implemented; no automated test yet)
- [x] Uploads over 20 MB or non-images are refused with a clear message (`tests/e2e/publish-flow.spec.ts`, `tests/unit/schemas-theme.test.ts`)

## Phase 3: Development logs
- [ ] A draft with images survives closing the tab and reopening it (autosave to the server plus a localStorage backup; no automated test yet)
- [x] Markdown and plain-text renderers pass fixture tests (headings, lists, links, code) (`tests/unit/content.test.ts`)
- [ ] History search finds a log by a word in its body (tsvector search implemented; no automated test yet)
- [x] A template fills {{game.title}} and {{version}} correctly (`tests/unit/content.test.ts`)

## Phase 4: Publishing engine
- [ ] A real log posts to the Discord test channel with its images (needs a Discord webhook)
- [ ] Killing the network mid-publish leads to an automatic retry and one post, not two (retry loop + idempotency implemented; manual check)
- [x] A failed destination shows the platform's message, and Retry works after fixing it (`tests/e2e/publish-flow.spec.ts`, webhook receiver returning 422)
- [ ] No secret appears in browser network responses, logs or Sentry (redaction unit-tested and secrets are never selected by user-facing queries; a dedicated network-response test is still to write; Sentry not added)

## Phase 5: Integrations
- [ ] One publish reaches Discord, a webhook receiver and a test subreddit, each tracked separately (webhook path proven end to end; Discord and Reddit need real accounts)
- [x] Webhook receiver verifies the signature using the documented header (`tests/e2e/publish-flow.spec.ts`, `docs/adapters/webhook.md`)
- [ ] An expired Reddit token refreshes without user action; a revoked one shows Reconnect (cron + refresh implemented and unit-tested; needs Reddit API access)

## Phase 6: Customization
- [ ] A custom theme saves, applies instantly and persists across devices (implemented; manual check)
- [x] The editor refuses a theme whose screen text fails 4.5:1 contrast (`tests/unit/schemas-theme.test.ts`)
- [ ] A failed publish sends one e-mail when notifications are on (implemented with Resend; needs RESEND_API_KEY)

## Phase 7: Polish and V1 release
- [ ] Lighthouse accessibility score of 90 or more on every screen (axe finds no serious or critical WCAG A/AA issues on all 8 screens: `tests/e2e/accessibility.spec.ts`; run Lighthouse on the preview)
- [x] Pokédex screen usable at 375 px width (screenshot-checked)
- [ ] Reviewer subagent reports no open high-severity findings (first review done in this build; re-run before the V1 PR)
- [ ] A week of real dev logs published from DevDex without manual fixes (Josh)

## Phase 8: Desktop (after V1)
- [x] `npm run build:desktop` produces a static export with no API routes
- [ ] src-tauri, deep-link sign-in, updater, signed Windows installer
- [ ] Installer runs on a clean Windows 11 machine without SmartScreen warnings
- [ ] Desktop and web show the same games, logs and queue for the same account
- [ ] Publishing from desktop goes through the same API and jobs as the web
