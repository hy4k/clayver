# Clayver data and Android setup

The live release serves the static files in dist. Nginx proxies POST /api/clayver to the Clayver Supabase edge function. It must pass HTTPS Origin and Cookie headers, verify the upstream TLS certificate, and must not cache responses or log request bodies. Data and session digests are in Supabase with anon/authenticated grants revoked and RLS enabled. The function alone uses its server-provided key and calls the service-role-only RPC.

Apply the database migration only to the dedicated Clayver project after reviewing its existing tables. Deploy index.ts as clayver-vault; the function performs its own device authentication, so it does not require a Supabase JWT. For initial owner setup generate a cryptographically random 48-byte secret, save only SHA256 digest in the config with a short expiry, and provide the owner the HTTPS fragment link privately. Never embed the setup link, passcode, secret keys, signing keys, or local records in Git. The owner sets their six-digit passcode once. A device session is represented by a Secure HttpOnly cookie, not browser-local application records. Existing browser data is removed only once its import succeeds.

The Android folder contains the installable website shell source. Preserve the local signing key privately for future APK updates; the public repository must never include private signing material.

## CoStudy Resident private preview

The Resident is only in the CoStudy Studio (not CoStudy.in). The approved handoff and next step live in a separate service-only table. The owner must explicitly save handoff text or choose "Keep next step"; the current thought and reply are not persisted. Only that short handoff and the current thought are sent to OpenAI; no project register, credentials, other studios, browsing, or background requests.

Before any production release, test `clayver_resident.sql` in an isolated Supabase database, including anonymous denial, stale revision, and concurrent reservations. Apply only after approval. Deploy the updated Edge function with its resident.mjs module; set the dedicated key as a server-side secret only after storage-target authorization. Enable `CLAYVER_RESIDENT_ENABLED=true` only after the migration is confirmed. Default is off; disable at any time. Hard trial cap is eight reserved requests per UTC day and forty total requests, including failed attempts, with a maximum 350 output tokens, fixed gpt-4.1-mini, 1,600-character thought/context and a 700-character next step. Provider spending/balance and data handling remain subject to OpenAI account terms; store:false is not a zero-retention promise.

Local unit tests: `node tests/resident.test.mjs`. A synthetic live check is opt-in with RUN_RESIDENT_LIVE=1 and a separately approved local OPENAI_API_KEY. Browser tests: `python tests/browser.py` (Playwright, local /tmp/chromium); uses only synthetic in-memory vault and model reply. No real database or production records are used. Never copy the key into dist, commit an env file, or send private actual project material during testing.

Isolated migration test: install the pinned `@electric-sql/pglite@0.6.4` separately (no production dependency), point `PGLITE_ROOT` at its package directory, and run `node tests/database.cjs` from the repo root. It creates only a memory database with synthetic roles, sessions and data.
