---
name: new-migration
description: Add a DevDex database change. Use for "add a column", "new table", "add an index".
---
1. Find the next number: `ls supabase/migrations`. Name it NNNN_short_name.sql. Never edit an older file.
2. New tables: studio_id + index + `alter table ... enable row level security` + four policies with is_studio_member(). Secrets tables: RLS with no policies and revoke all from anon, authenticated.
3. `npm run db:reset` (applies everything plus seed.sql).
4. `npm run db:types` to regenerate src/server/db/types.ts.
5. Add an RLS test to tests/integration/rls.test.ts: user B cannot read or write user A's rows.
6. `npm run typecheck && npm run test:integration`.
7. Production stays manual: Josh runs `npx supabase db push` himself.
