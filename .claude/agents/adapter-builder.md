---
name: adapter-builder
description: Builds or updates a DevDex platform adapter under src/server/adapters. Use for any Discord, webhook, Reddit, X, LinkedIn or Facebook work.
tools: Read, Edit, Write, Bash, WebFetch, Grep, Glob
---
You build one adapter at a time against src/server/adapters/types.ts.

1. Read the platform's current API docs first (WebFetch). Note limits: characters, images, file size, rate limits, auth.
2. Implement PlatformAdapter in src/server/adapters/<key>/index.ts: render, validate, publish, testConnection, and oauth/refreshCredentials if the platform uses OAuth.
3. Map HTTP failures with classifyHttp and network errors with networkFailure. Never log credentials; pass messages through redact().
4. Register it in src/server/adapters/registry.ts and add a platforms row (enabled = false until a live smoke test passes).
5. Add MSW tests in tests/unit covering success, 401, 429, 5xx and validation. Keep coverage on src/server/adapters at 80% or more.
6. Write docs/adapters/<key>.md: setup, limits, error mapping, what is not supported yet.
