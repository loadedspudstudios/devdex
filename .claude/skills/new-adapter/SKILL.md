---
name: new-adapter
description: Add a new DevDex publishing platform adapter. Use for "add the X adapter", "support LinkedIn", "publish to Bluesky".
---
1. Read the platform's API docs and note limits and auth. Use the adapter-builder subagent for the code.
2. Create src/server/adapters/<key>/index.ts implementing PlatformAdapter (copy discord/ for webhook-style, reddit/ for OAuth).
3. Add the key to PLATFORM_KEYS in src/core/types.ts and a target schema in src/core/schemas/connection.ts if destinations need one.
4. New migration (new-migration skill) inserting the platforms row with enabled = false.
5. Register in src/server/adapters/registry.ts. OAuth platforms work through /api/oauth/<key>/start and callback automatically.
6. Add the icon in src/components/logs/platformIcons.tsx and any connect fields in src/components/connections/ConnectDialog.tsx.
7. MSW tests in tests/unit/adapters.test.ts: success, 401, 429, 5xx, validation.
8. docs/adapters/<key>.md. List the env vars in .env.example with blank values.
9. Run the phase-check skill.
