---
name: phase-check
description: Check whether a DevDex phase is done. Use for "is phase N done?" and at the end of each phase before opening the PR.
---
1. Run, in order, and record pass or fail for each:
   - npm run typecheck
   - npm run lint
   - npm run test:coverage (80% line coverage on src/core and src/server/adapters)
   - npm run db:reset && npm run test:integration
   - npm run build && npm run build:desktop
   - npm run test:e2e
2. Open docs/milestones.md, find the Phase N section and tick each check that the runs above (or a manual check you can perform) prove. Leave manual-only checks (live posts, production deploys) unticked and list them for Josh.
3. Report: what passes, what fails with the first error, and what needs Josh.
